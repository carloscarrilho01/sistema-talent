import { NextRequest, NextResponse } from "next/server"
import { revalidatePath } from "next/cache"
import { createClient } from "@/lib/supabase/server"
import { createServiceClient } from "@/lib/supabase/server"
import { fecharIndicacaoSchema } from "@/lib/validacoes"
import { calcularFaixa, FAIXAS_PADRAO, reaisParaCentavos, dentroJanela } from "@/lib/comissoes"

export async function POST(req: NextRequest) {
  try {
  const supabase = await createClient()
  const service = createServiceClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Não autenticado" }, { status: 401 })

  const { data: usuario } = await supabase.from("usuarios").select("perfil").eq("id", user.id).single()
  if (usuario?.perfil !== "admin") return NextResponse.json({ error: "Acesso negado" }, { status: 403 })

  const body = await req.json()
  const { indicacao_id, ...formData } = body

  const parsed = fecharIndicacaoSchema.safeParse(formData)
  if (!parsed.success) {
    const fields = parsed.error.flatten().fieldErrors
    const firstMsg = Object.values(fields).flat()[0] ?? "Dados inválidos"
    return NextResponse.json({ error: firstMsg }, { status: 400 })
  }

  const { servico, num_vagas, valor_total_reais, data_assinatura, previsao_conclusao } = parsed.data

  // Busca indicação
  const { data: indicacao } = await service
    .from("indicacoes")
    .select("id, cliente_id, parceiro_id, etapa")
    .eq("id", indicacao_id)
    .single()

  if (!indicacao) return NextResponse.json({ error: "Indicação não encontrada" }, { status: 404 })

  // Verifica se já existe contrato para esta indicação
  const { data: contratoExistente } = await service
    .from("contratos")
    .select("id")
    .eq("indicacao_id", indicacao_id)
    .single()
  if (contratoExistente) return NextResponse.json({ error: "Contrato já cadastrado para esta indicação" }, { status: 400 })

  // Busca faixas de repasse do parceiro (ou globais)
  const { data: faixasDB } = await service
    .from("faixas_repasse")
    .select("*")
    .or(`parceiro_id.eq.${indicacao.parceiro_id},parceiro_id.is.null`)
    .order("valor_minimo")

  const faixas = faixasDB?.length ? faixasDB : FAIXAS_PADRAO

  const valorCentavos = reaisParaCentavos(valor_total_reais)

  // Calcula comissão
  const { percentual, repasseTotal } = calcularFaixa(valorCentavos, faixas as typeof FAIXAS_PADRAO)

  // Verifica janela de 12 meses
  const { data: cliente } = await service
    .from("clientes")
    .select("data_primeiro_contrato, fim_janela")
    .eq("id", indicacao.cliente_id)
    .single()

  let dentro = true
  if (cliente?.data_primeiro_contrato) {
    dentro = dentroJanela(
      new Date(cliente.data_primeiro_contrato),
      new Date(data_assinatura)
    )
  }

  // Cria contrato
  const { data: contrato, error: contratoError } = await service
    .from("contratos")
    .insert({
      cliente_id: indicacao.cliente_id,
      indicacao_id,
      servico,
      num_vagas: num_vagas ?? null,
      valor_total: valorCentavos,
      faixa_percentual: percentual,
      repasse_total: repasseTotal,
      dentro_janela: dentro,
      data_assinatura,
      previsao_conclusao: previsao_conclusao || null,
      status: "ativo",
    })
    .select()
    .single()

  if (contratoError) return NextResponse.json({ error: contratoError.message }, { status: 500 })

  // Muda etapa da indicação para "fechada"
  await service.from("indicacoes").update({ etapa: "fechada", etapa_projeto: "em_andamento" }).eq("id", indicacao_id)

  await service.from("eventos").insert({
    indicacao_id,
    tipo: "mudanca_etapa",
    autor_id: user.id,
    texto: `Contrato fechado. Valor: R$ ${valor_total_reais.toLocaleString("pt-BR", { minimumFractionDigits: 2 })} · Repasse previsto: ${percentual}%.`,
    metadata: { etapa_nova: "fechada", contrato_id: contrato.id },
  })

  // Atualiza as telas afetadas (contrato gera parcelas e repasses via trigger)
  revalidatePath("/indicacoes")
  revalidatePath(`/indicacoes/${indicacao_id}`)
  revalidatePath("/dashboard")
  revalidatePath("/extrato")

  return NextResponse.json(contrato, { status: 201 })
  } catch (err: unknown) {
    console.error("[POST /api/contratos]", err)
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro interno do servidor" },
      { status: 500 }
    )
  }
}
