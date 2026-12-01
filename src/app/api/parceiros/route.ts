import { NextRequest, NextResponse } from "next/server"
import { createServiceClient, createClient } from "@/lib/supabase/server"
import { enviarEmailConviteParceiro } from "@/lib/emails/send"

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

  // Gera o link de convite (cria auth.users + retorna URL de aceite)
  const { data: linkData, error: linkError } = await service.auth.admin.generateLink({
    type: "invite",
    email: email.trim(),
    options: {
      data: { nome: nome.trim(), perfil: "parceiro" },
      redirectTo: `${APP_URL}/dashboard`,
    },
  })

  if (linkError) {
    if (linkError.message.includes("already been registered")) {
      return NextResponse.json({ error: "E-mail já cadastrado no sistema" }, { status: 409 })
    }
    return NextResponse.json({ error: linkError.message }, { status: 400 })
  }

  const userId = linkData.user.id
  const inviteUrl = linkData.properties.action_link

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

  // Envia email de convite via Resend com template personalizado
  await enviarEmailConviteParceiro({ nome: nome.trim(), email: email.trim(), inviteUrl })

  return NextResponse.json(parceiro, { status: 201 })
}
