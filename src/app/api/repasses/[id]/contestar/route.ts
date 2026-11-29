import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { createServiceClient } from "@/lib/supabase/server"

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const supabase = await createClient()
  const service = createServiceClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Não autenticado" }, { status: 401 })

  const { motivo } = await req.json()
  if (!motivo?.trim()) return NextResponse.json({ error: "Motivo obrigatório" }, { status: 400 })

  const { data: repasse } = await service.from("repasses").select("*").eq("id", id).single()
  if (!repasse) return NextResponse.json({ error: "Repasse não encontrado" }, { status: 404 })

  // Registra a contestação como um evento na indicação relacionada
  const { data: parcela } = await service
    .from("parcelas")
    .select("contrato_id")
    .eq("id", repasse.parcela_id)
    .single()

  if (parcela) {
    const { data: contrato } = await service
      .from("contratos")
      .select("indicacao_id")
      .eq("id", parcela.contrato_id)
      .single()

    if (contrato) {
      await service.from("eventos").insert({
        indicacao_id: contrato.indicacao_id,
        tipo: "contestacao",
        autor_id: user.id,
        texto: `Contestação de repasse: ${motivo}`,
        metadata: { repasse_id: id, valor: repasse.valor },
      })
    }
  }

  // Marca o repasse como retido enquanto em análise
  await service.from("repasses").update({ ajuste_motivo: `Contestado: ${motivo}` }).eq("id", id)

  return NextResponse.json({ ok: true })
}
