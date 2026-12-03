import { NextRequest, NextResponse } from "next/server"
import { revalidatePath } from "next/cache"
import { createClient } from "@/lib/supabase/server"
import { createServiceClient } from "@/lib/supabase/server"
import type { EtapaIndicacao } from "@/types"
import { enviarEmailMudancaEtapa } from "@/lib/emails/send"

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
  const { id } = await params
  const supabase = await createClient()
  const service = createServiceClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Não autenticado" }, { status: 401 })

  // Apenas admin pode mover etapas
  const { data: usuario } = await supabase
    .from("usuarios")
    .select("perfil")
    .eq("id", user.id)
    .single()

  if (usuario?.perfil !== "admin") {
    return NextResponse.json({ error: "Acesso negado" }, { status: 403 })
  }

  const body = await req.json()
  const { etapa, nota, motivo_perda, etapa_projeto } = body as {
    etapa: EtapaIndicacao
    nota?: string
    motivo_perda?: string
    etapa_projeto?: string
  }

  const etapasValidas: EtapaIndicacao[] = [
    "indicada", "validada", "reuniao_diagnostico",
    "proposta_enviada", "negociacao", "fechada", "perdida",
  ]

  if (!etapasValidas.includes(etapa)) {
    return NextResponse.json({ error: "Etapa inválida" }, { status: 400 })
  }

  if (etapa === "perdida" && !motivo_perda) {
    return NextResponse.json({ error: "Motivo de perda obrigatório" }, { status: 400 })
  }

  // Busca indicação atual
  const { data: indicacao } = await service
    .from("indicacoes")
    .select("etapa, parceiro_id")
    .eq("id", id)
    .single()

  if (!indicacao) return NextResponse.json({ error: "Indicação não encontrada" }, { status: 404 })

  const updates: Record<string, unknown> = { etapa }
  if (motivo_perda) updates.motivo_perda = motivo_perda
  if (etapa_projeto) updates.etapa_projeto = etapa_projeto
  if (etapa === "fechada") updates.etapa_projeto = "em_andamento"

  const { error: updateError } = await service
    .from("indicacoes")
    .update(updates)
    .eq("id", id)

  if (updateError) return NextResponse.json({ error: updateError.message }, { status: 500 })

  // Grava evento
  const textoEvento = nota
    || `Etapa atualizada para "${etapa}"${motivo_perda ? ` — Motivo: ${motivo_perda}` : ""}.`

  await service.from("eventos").insert({
    indicacao_id: id,
    tipo: "mudanca_etapa",
    autor_id: user.id,
    texto: textoEvento,
    metadata: {
      etapa_anterior: indicacao.etapa,
      etapa_nova: etapa,
      motivo_perda: motivo_perda || null,
    },
  })

  // Notifica parceiro por e-mail
  const { data: parceiroInfo } = await service
    .from("parceiros")
    .select("nome, usuario:usuarios(email)")
    .eq("id", indicacao.parceiro_id)
    .single()

  const { data: clienteInfo } = await service
    .from("indicacoes")
    .select("cliente:clientes(razao_social)")
    .eq("id", id)
    .single()

  const parceiroEmail = (parceiroInfo?.usuario as { email?: string } | null)?.email
  const clienteNome = (clienteInfo?.cliente as unknown as { razao_social: string } | null)?.razao_social ?? ""

  if (parceiroEmail) {
    void enviarEmailMudancaEtapa({
      parceiroEmail,
      parceiroNome: parceiroInfo?.nome ?? "Parceiro",
      clienteRazaoSocial: clienteNome,
      etapaAnterior: indicacao.etapa,
      etapaNova: etapa,
      motivo: motivo_perda ?? nota ?? null,
      indicacaoId: id,
    }).catch(console.error)
  }

  revalidatePath("/indicacoes")
  revalidatePath(`/indicacoes/${id}`)
  revalidatePath("/dashboard")

  return NextResponse.json({ ok: true })
  } catch (err: unknown) {
    console.error("[PATCH /api/indicacoes/[id]/etapa]", err)
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro interno do servidor" },
      { status: 500 }
    )
  }
}
