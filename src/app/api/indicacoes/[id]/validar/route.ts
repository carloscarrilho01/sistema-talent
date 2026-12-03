import { NextRequest, NextResponse } from "next/server"
import { revalidatePath } from "next/cache"
import { createClient } from "@/lib/supabase/server"
import { createServiceClient } from "@/lib/supabase/server"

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

    const { aceitar, motivo } = await req.json()

    if (aceitar) {
      const { error: updError } = await service.from("indicacoes").update({ etapa: "validada", validada_em: new Date().toISOString() }).eq("id", id)
      if (updError) return NextResponse.json({ error: updError.message }, { status: 500 })
      await service.from("eventos").insert({
        indicacao_id: id, tipo: "validacao", autor_id: user.id,
        texto: "Indicação validada pela talent.rh.",
        metadata: { etapa_nova: "validada" },
      })
    } else {
      if (!motivo) return NextResponse.json({ error: "Motivo obrigatório" }, { status: 400 })
      const { error: updError } = await service.from("indicacoes").update({
        recusada_em: new Date().toISOString(),
        motivo_recusa: motivo,
      }).eq("id", id)
      if (updError) return NextResponse.json({ error: updError.message }, { status: 500 })
      await service.from("eventos").insert({
        indicacao_id: id, tipo: "recusa", autor_id: user.id,
        texto: `Indicação recusada. Motivo: ${motivo}`,
      })
    }

    revalidatePath("/indicacoes")
    revalidatePath(`/indicacoes/${id}`)
    revalidatePath("/dashboard")

    return NextResponse.json({ ok: true })
  } catch (err: unknown) {
    console.error("[PATCH /api/indicacoes/[id]/validar]", err)
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro interno do servidor" },
      { status: 500 }
    )
  }
}
