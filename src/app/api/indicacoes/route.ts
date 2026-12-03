import { NextRequest, NextResponse } from "next/server"
import { revalidatePath } from "next/cache"
import { createServiceClient } from "@/lib/supabase/server"
import { createClient } from "@/lib/supabase/server"
import { novaIndicacaoSchema } from "@/lib/validacoes"
import { limparCNPJ } from "@/lib/validacoes"
import { enviarEmailNovaIndicacao } from "@/lib/emails/send"

export async function GET(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Não autenticado" }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const etapa = searchParams.get("etapa")
  const parceiro_id = searchParams.get("parceiro_id")

  let query = supabase
    .from("indicacoes")
    .select(`
      *,
      cliente:clientes(id, razao_social, cnpj, fim_janela),
      contrato:contratos(id, valor_total, faixa_percentual, repasse_total, status, data_assinatura)
    `)
    .order("criado_em", { ascending: false })

  if (etapa) query = query.eq("etapa", etapa)
  if (parceiro_id) query = query.eq("parceiro_id", parceiro_id)

  const { data, error } = await query
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  return NextResponse.json(data)
}

export async function POST(req: NextRequest) {
  try {
  const supabase = await createClient()
  const service = createServiceClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Não autenticado" }, { status: 401 })

  const body = await req.json()
  const parsed = novaIndicacaoSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 })
  }

  const { razao_social, cnpj, decisor_nome, decisor_cargo, decisor_telefone, decisor_email, porte, interesse, observacoes } = parsed.data

  // Busca parceiro_id do usuário atual
  const { data: parceiroDoUsuario } = await supabase
    .from("parceiros")
    .select("id")
    .eq("usuario_id", user.id)
    .single()

  // Admin não tem registro em parceiros — auto-seleciona o primeiro parceiro ativo
  let parceiro_id: string | undefined = parceiroDoUsuario?.id ?? body.parceiro_id
  if (!parceiro_id) {
    const { data: primeiroParceiro } = await service
      .from("parceiros")
      .select("id")
      .limit(1)
      .single()
    parceiro_id = primeiroParceiro?.id
  }
  if (!parceiro_id) {
    return NextResponse.json({ error: "Nenhum parceiro cadastrado no sistema" }, { status: 400 })
  }

  const cnpjLimpo = cnpj ? limparCNPJ(cnpj) : null

  // Verifica CNPJ duplicado apenas se foi informado
  if (cnpjLimpo) {
    const { data: check } = await service.rpc("verificar_cnpj_disponivel", {
      p_cnpj: cnpjLimpo,
      p_parceiro_id: parceiro_id,
    })

    if (!check?.disponivel) {
      return NextResponse.json(
        { error: "CNPJ já cadastrado", cliente: check },
        { status: 409 }
      )
    }
  }

  // Cria ou busca cliente
  const clientePayload = cnpjLimpo
    ? { razao_social, cnpj: cnpjLimpo, parceiro_id }
    : { razao_social, cnpj: null as unknown as string, parceiro_id }

  const { data: cliente, error: clienteError } = await service
    .from("clientes")
    .insert(clientePayload)
    .select()
    .single()

  if (clienteError) {
    return NextResponse.json({ error: clienteError.message }, { status: 500 })
  }

  // Cria indicação
  const { data: indicacao, error: indError } = await service
    .from("indicacoes")
    .insert({
      cliente_id: cliente.id,
      parceiro_id,
      decisor_nome,
      decisor_cargo: decisor_cargo || null,
      decisor_telefone: decisor_telefone || null,
      decisor_email: decisor_email || null,
      porte: porte || null,
      interesse: interesse || null,
      observacoes: observacoes || null,
      etapa: "indicada",
    })
    .select()
    .single()

  if (indError) {
    return NextResponse.json({ error: indError.message }, { status: 500 })
  }

  // Grava evento inicial
  await service.from("eventos").insert({
    indicacao_id: indicacao.id,
    tipo: "mudanca_etapa",
    autor_id: user.id,
    texto: "Indicação cadastrada.",
    metadata: { etapa_nova: "indicada" },
  })

  // Notifica admins por e-mail
  const { data: admins } = await service
    .from("usuarios")
    .select("email")
    .eq("perfil", "admin")
    .eq("ativo", true)

  const parceiroUser = await service
    .from("parceiros")
    .select("nome")
    .eq("id", parceiro_id)
    .single()

  for (const admin of admins ?? []) {
    void enviarEmailNovaIndicacao({
      adminEmail: admin.email,
      parceiroNome: parceiroUser.data?.nome ?? "Parceiro",
      clienteRazaoSocial: razao_social,
      clienteCnpj: cnpj ?? "",
      decisorNome: decisor_nome,
      indicacaoId: indicacao.id,
    }).catch(console.error)
  }

  // Atualiza listas e painel
  revalidatePath("/indicacoes")
  revalidatePath("/dashboard")

  return NextResponse.json(indicacao, { status: 201 })
  } catch (err: unknown) {
    console.error("[POST /api/indicacoes]", err)
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro interno do servidor" },
      { status: 500 }
    )
  }
}
