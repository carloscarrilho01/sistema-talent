import { NextRequest, NextResponse } from "next/server"
import { createServiceClient } from "@/lib/supabase/server"
import { createHmac } from "crypto"

function makeInviteSig(uid: string, email: string, exp: number): string {
  return createHmac("sha256", process.env.SUPABASE_SERVICE_ROLE_KEY!)
    .update(`${uid}:${email}:${exp}`)
    .digest("hex")
}

export async function POST(req: NextRequest) {
  try {
  const { uid, exp, sig, password } = await req.json()

  if (!uid || !exp || !sig || !password) {
    return NextResponse.json({ error: "Parâmetros inválidos" }, { status: 400 })
  }

  if (password.length < 8) {
    return NextResponse.json({ error: "Senha muito curta" }, { status: 400 })
  }

  // Verifica expiração
  if (Date.now() > Number(exp)) {
    return NextResponse.json({ error: "Link expirado. Peça um novo convite ao administrador." }, { status: 410 })
  }

  const service = createServiceClient()

  // Busca email do usuário no banco
  const { data: usuario } = await service
    .from("usuarios")
    .select("email")
    .eq("id", uid)
    .single()

  if (!usuario) {
    return NextResponse.json({ error: "Usuário não encontrado" }, { status: 404 })
  }

  // Verifica assinatura HMAC
  const expected = makeInviteSig(uid, usuario.email, Number(exp))
  if (expected !== sig) {
    return NextResponse.json({ error: "Link inválido" }, { status: 403 })
  }

  // Define a senha via admin API (sem OTP)
  const { error: updateError } = await service.auth.admin.updateUserById(uid, { password })
  if (updateError) {
    return NextResponse.json({ error: updateError.message }, { status: 500 })
  }

  return NextResponse.json({ email: usuario.email })
  } catch (err: unknown) {
    console.error("[POST /api/auth/confirmar]", err)
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro interno do servidor" },
      { status: 500 }
    )
  }
}
