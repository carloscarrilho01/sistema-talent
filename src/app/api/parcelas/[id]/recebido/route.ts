import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { createServiceClient } from "@/lib/supabase/server"
import { enviarEmailComissaoLiberada } from "@/lib/emails/send"

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const supabase = await createClient()
  const service = createServiceClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Não autenticado" }, { status: 401 })

  const { data: usuario } = await supabase.from("usuarios").select("perfil").eq("id", user.id).single()
  if (usuario?.perfil !== "admin") return NextResponse.json({ error: "Acesso negado" }, { status: 403 })

  const { valor_recebido, recebido_em } = await req.json()

  const { data: parcela } = await service.from("parcelas").select("*").eq("id", id).single()
  if (!parcela) return NextResponse.json({ error: "Parcela não encontrada" }, { status: 404 })
  if (parcela.status === "recebida") return NextResponse.json({ error: "Parcela já marcada como recebida" }, { status: 400 })

  const { error } = await service.from("parcelas").update({
    status: "recebida",
    recebido_em: recebido_em ?? new Date().toISOString().split("T")[0],
    valor_recebido: valor_recebido ?? parcela.valor,
  }).eq("id", id)

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  // O trigger do banco já libera o repasse automaticamente

  // Notifica parceiro por e-mail (comissão liberada)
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

    const { data: contratoInfo } = await service
      .from("contratos")
      .select("servico, indicacao_id, cliente:clientes(razao_social)")
      .eq("id", parcela.contrato_id)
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
  if (parcela.tipo === "saldo") {
    const { data: contrato } = await service.from("contratos").select("id, indicacao_id").eq("id", parcela.contrato_id).single()
    if (contrato) {
      await service.from("contratos").update({
        status: "concluido",
        data_conclusao: new Date().toISOString().split("T")[0],
      }).eq("id", contrato.id)

      await service.from("indicacoes").update({ etapa_projeto: "concluida" }).eq("id", contrato.indicacao_id)
    }
  }

  return NextResponse.json({ ok: true })
}
