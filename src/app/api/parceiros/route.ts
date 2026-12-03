import { NextRequest, NextResponse } from "next/server"
import { revalidatePath } from "next/cache"
import { createServiceClient, createClient } from "@/lib/supabase/server"
import { enviarEmailConviteParceiro } from "@/lib/emails/send"
import { createHmac } from "crypto"

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://sistema-talent.vercel.app"

function makeInviteSig(uid: string, email: string, exp: number): string {
  return createHmac("sha256", process.env.SUPABASE_SERVICE_ROLE_KEY!)
    .update(`${uid}:${email}:${exp}`)
    .digest("hex")
}

export async function POST(req: NextRequest) {
  try {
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

  // Cria usuário já confirmado (sem OTP do Supabase)
  const { data: authData, error: authError } = await service.auth.admin.createUser({
    email: email.trim(),
    email_confirm: true,
    user_metadata: { nome: nome.trim(), perfil: "parceiro" },
  })

  if (authError) {
    if (authError.message.toLowerCase().includes("already registered") ||
        authError.message.toLowerCase().includes("already been registered")) {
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
    await service.auth.admin.deleteUser(userId)
    return NextResponse.json({ error: usuarioError.message }, { status: 500 })
  }

  // Cria registro em public.parceiros
  const { data: parceiro, error: parceiroError } = await service
    .from("parceiros")
    .insert({ usuario_id: userId, nome: nome.trim() })
    .select()
    .single()

  if (parceiroError) {
    await service.auth.admin.deleteUser(userId)
    return NextResponse.json({ error: parceiroError.message }, { status: 500 })
  }

  // Gera token HMAC assinado válido por 72h (sem OTP do Supabase)
  const exp = Date.now() + 72 * 60 * 60 * 1000
  const sig = makeInviteSig(userId, email.trim(), exp)
  const inviteUrl = `${APP_URL}/confirmar?uid=${userId}&exp=${exp}&sig=${sig}`

  await enviarEmailConviteParceiro({ nome: nome.trim(), email: email.trim(), inviteUrl })

  revalidatePath("/configuracoes")

  return NextResponse.json(parceiro, { status: 201 })
  } catch (err: unknown) {
    console.error("[POST /api/parceiros]", err)
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro interno do servidor" },
      { status: 500 }
    )
  }
}
