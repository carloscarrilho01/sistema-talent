import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { createServiceClient } from "@/lib/supabase/server"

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

  const { aceitar, motivo } = await req.json()

  if (aceitar) {
    await service.from("indicacoes").update({ etapa: "validada", validada_em: new Date().toISOString() }).eq("id", id)
    await service.from("eventos").insert({
      indicacao_id: id, tipo: "validacao", autor_id: user.id,
      texto: "Indicação validada pela talent.rh.",
      metadata: { etapa_nova: "validada" },
    })
  } else {
    if (!motivo) return NextResponse.json({ error: "Motivo obrigatório" }, { status: 400 })
    await service.from("indicacoes").update({
      recusada_em: new Date().toISOString(),
      motivo_recusa: motivo,
    }).eq("id", id)
    await service.from("eventos").insert({
      indicacao_id: id, tipo: "recusa", autor_id: user.id,
      texto: `Indicação recusada. Motivo: ${motivo}`,
    })
  }

  return NextResponse.json({ ok: true })
}
