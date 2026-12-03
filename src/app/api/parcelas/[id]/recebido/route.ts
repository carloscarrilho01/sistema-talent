import { NextRequest, NextResponse } from "next/server"
import { revalidatePath } from "next/cache"
import { createClient } from "@/lib/supabase/server"
import { createServiceClient } from "@/lib/supabase/server"
import { enviarEmailComissaoLiberada } from "@/lib/emails/send"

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

    const { data: usuario } = await supabase.from("usuarios").select("perfil").eq("id", user.id).single()
    if (usuario?.perfil !== "admin") return NextResponse.json({ error: "Acesso negado" }, { status: 403 })

    const { valor_recebido, recebido_em } = await req.json()

    const { data: parcela, error: parcelaError } = await service.from("parcelas").select("*").eq("id", id).single()
    if (parcelaError || !parcela) return NextResponse.json({ error: "Parcela não encontrada" }, { status: 404 })
    if (parcela.status === "recebida") return NextResponse.json({ error: "Parcela já marcada como recebida" }, { status: 400 })

    const { data: atualizada, error } = await service.from("parcelas").update({
      status: "recebida",
      recebido_em: recebido_em ?? new Date().toISOString().split("T")[0],
      valor_recebido: valor_recebido ?? parcela.valor,
    }).eq("id", id).eq("status", "pendente").select("id")

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    if (!atualizada?.length) {
      return NextResponse.json({ error: "Parcela não pôde ser atualizada (status inesperado)" }, { status: 409 })
    }

    // O trigger do banco já libera o repasse automaticamente

    // Descobre a indicação relacionada (para revalidar a página de detalhe)
    const { data: contratoInfo } = await service
      .from("contratos")
      .select("id, servico, indicacao_id, cliente:clientes(razao_social)")
      .eq("id", parcela.contrato_id)
      .single()

    // Notifica parceiro por e-mail (comissão liberada) — não bloqueia a resposta
    const { data: repasse } = await service
      .from("repasses")
      .select("valor, parceiro_id")
      .eq("parcela_id", id)
      .single()

    if (repasse) {
      const { data: parceiroInfo } = await service
        .from("parceiros")
        .select("nome, usuario:usuarios(email)")
        .eq("id", repasse.parceiro_id)
        .single()

      const parceiroEmail = (parceiroInfo?.usuario as { email?: string } | null)?.email
      const clienteNome = (contratoInfo?.cliente as unknown as { razao_social: string } | null)?.razao_social ?? ""

      if (parceiroEmail) {
        void enviarEmailComissaoLiberada({
          parceiroEmail,
          parceiroNome: parceiroInfo?.nome ?? "Parceiro",
          clienteRazaoSocial: clienteNome,
          servico: contratoInfo?.servico ?? "",
          tipoParcela: parcela.tipo as "entrada" | "saldo",
          valorRepasse: repasse.valor,
          indicacaoId: contratoInfo?.indicacao_id ?? "",
        }).catch(console.error)
      }
    }

    // Se for parcela de saldo, marcar contrato como concluído
    if (parcela.tipo === "saldo" && contratoInfo) {
      const { error: contratoError } = await service.from("contratos").update({
        status: "concluido",
        data_conclusao: new Date().toISOString().split("T")[0],
      }).eq("id", contratoInfo.id)
      if (contratoError) return NextResponse.json({ error: contratoError.message }, { status: 500 })

      const { error: indError } = await service.from("indicacoes").update({ etapa_projeto: "concluida" }).eq("id", contratoInfo.indicacao_id)
      if (indError) return NextResponse.json({ error: indError.message }, { status: 500 })
    }

    // Atualiza as telas que mostram parcelas/repasses (admin e parceiro)
    revalidatePath("/extrato")
    revalidatePath("/dashboard")
    if (contratoInfo?.indicacao_id) revalidatePath(`/indicacoes/${contratoInfo.indicacao_id}`)

    return NextResponse.json({ ok: true })
  } catch (err: unknown) {
    console.error("[PATCH /api/parcelas/[id]/recebido]", err)
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro interno do servidor" },
      { status: 500 }
    )
  }
}
