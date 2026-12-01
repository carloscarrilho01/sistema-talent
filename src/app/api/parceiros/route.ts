import { NextRequest, NextResponse } from "next/server"
import { createServiceClient, createClient } from "@/lib/supabase/server"

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://sistema-talent.vercel.app"

export async function POST(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Não autenticado" }, { status: 401 })

  const { data: usuarioAtual } = await supabase
    .from("usuarios")
    .select("perfil")
    .eq("id", user.id)
    .single()

  if (usuarioAtual?.perfil !== "admin") {
    return NextResponse.json({ error: "Acesso negado" }, { status: 403 })
  }

  const body = await req.json()
  const { nome, email } = body

  if (!nome?.trim() || !email?.trim()) {
    return NextResponse.json({ error: "Nome e e-mail são obrigatórios" }, { status: 400 })
  }

  const service = createServiceClient()

  // Convida via Supabase Auth (envia email de convite com template do dashboard)
  const { data: authData, error: authError } = await service.auth.admin.inviteUserByEmail(email.trim(), {
    data: { nome: nome.trim(), perfil: "parceiro" },
    redirectTo: `${APP_URL}/dashboard`,
  })

  if (authError) {
    if (authError.message.includes("already been registered")) {
      return NextResponse.json({ error: "E-mail já cadastrado no sistema" }, { status: 409 })
    }
    return NextResponse.json({ error: authError.message }, { status: 400 })
  }

  const userId = authData.user.id

  // Cria registro em public.usuarios
  const { error: usuarioError } = await service
    .from("usuarios")
    .insert({ id: userId, nome: nome.trim(), email: email.trim(), perfil: "parceiro" })

  if (usuarioError) {
    return NextResponse.json({ error: usuarioError.message }, { status: 500 })
  }

  // Cria registro em public.parceiros
  const { data: parceiro, error: parceiroError } = await service
    .from("parceiros")
    .insert({ usuario_id: userId, nome: nome.trim() })
    .select()
    .single()

  if (parceiroError) {
    return NextResponse.json({ error: parceiroError.message }, { status: 500 })
  }

  return NextResponse.json(parceiro, { status: 201 })
}
