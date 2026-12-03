import { NextRequest, NextResponse } from "next/server"
import { revalidatePath } from "next/cache"
import { createClient } from "@/lib/supabase/server"
import { createServiceClient } from "@/lib/supabase/server"

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const supabase = await createClient()
    const service = createServiceClient()

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: "Não autenticado" }, { status: 401 })

    const { texto } = await req.json()
    if (!texto?.trim()) {
      return NextResponse.json({ error: "Texto obrigatório" }, { status: 400 })
    }

    // Verifica acesso à indicação
    const { data: indicacao } = await supabase
      .from("indicacoes")
      .select("id")
      .eq("id", id)
      .single()

    if (!indicacao) return NextResponse.json({ error: "Indicação não encontrada" }, { status: 404 })

    const { error } = await service.from("eventos").insert({
      indicacao_id: id,
      tipo: "comentario",
      autor_id: user.id,
      texto: texto.trim(),
    })

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })

    revalidatePath(`/indicacoes/${id}`)

    return NextResponse.json({ ok: true })
  } catch (err: unknown) {
    console.error("[POST /api/indicacoes/[id]/comentario]", err)
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro interno do servidor" },
      { status: 500 }
    )
  }
}
