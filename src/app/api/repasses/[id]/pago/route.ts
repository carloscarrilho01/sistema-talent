import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { createServiceClient } from "@/lib/supabase/server"
import { enviarEmailComissaoPaga } from "@/lib/emails/send"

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

  const body = await req.json()
  const { data_pagamento, comprovante_path, agrupar_repasses } = body

  const { data: repasse } = await service.from("repasses").select("*").eq("id", id).single()
  if (!repasse) return NextResponse.json({ error: "Repasse não encontrado" }, { status: 404 })
  if (repasse.status !== "liberado") {
    return NextResponse.json({ error: "Repasse ainda não está liberado" }, { status: 400 })
  }

  // IDs dos repasses a quitar (pode ser um ou vários em lote)
  const repasse_ids: string[] = agrupar_repasses ?? [id]

  // Calcula valor total do pagamento
  const { data: repasses } = await service
    .from("repasses")
    .select("valor")
    .in("id", repasse_ids)
    .eq("status", "liberado")

  const valorTotal = repasses?.reduce((acc: number, r: { valor: number }) => acc + r.valor, 0) ?? repasse.valor

  // Cria pagamento ao parceiro
  const { data: pagamento, error: pgError } = await service
    .from("pagamentos_parceiro")
    .insert({
      parceiro_id: repasse.parceiro_id,
      data: data_pagamento ?? new Date().toISOString().split("T")[0],
      valor_total: valorTotal,
      comprovante_path: comprovante_path ?? null,
    })
    .select()
    .single()

  if (pgError) return NextResponse.json({ error: pgError.message }, { status: 500 })

  // Atualiza status dos repasses
  const { error: updateError } = await service
    .from("repasses")
    .update({ status: "pago", pagamento_id: pagamento.id })
    .in("id", repasse_ids)

  if (updateError) return NextResponse.json({ error: updateError.message }, { status: 500 })

  // Notifica parceiro por e-mail
  const { data: parceiroInfo } = await service
    .from("parceiros")
    .select("nome, usuario:usuarios(email)")
    .eq("id", repasse.parceiro_id)
    .single()

  const parceiroEmail = (parceiroInfo?.usuario as { email?: string } | null)?.email
  if (parceiroEmail) {
    void enviarEmailComissaoPaga({
      parceiroEmail,
      parceiroNome: parceiroInfo?.nome ?? "Parceiro",
      valorTotal: pagamento.valor_total,
      dataPagamento: pagamento.data,
      comprovanteUrl: comprovante_path ?? null,
    }).catch(console.error)
  }

  return NextResponse.json({ ok: true, pagamento_id: pagamento.id })
}
