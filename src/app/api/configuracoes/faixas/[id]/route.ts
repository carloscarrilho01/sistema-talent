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

  const { percentual } = await req.json()
  if (typeof percentual !== "number" || percentual < 1 || percentual > 100) {
    return NextResponse.json({ error: "Percentual inválido (1–100)" }, { status: 400 })
  }

  const { error } = await service.from("faixas_repasse").update({ percentual }).eq("id", id)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  return NextResponse.json({ ok: true })
}
