import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { limparCNPJ } from "@/lib/validacoes"

export async function GET(req: NextRequest) {
  try {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Não autenticado" }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const cnpj = limparCNPJ(searchParams.get("cnpj") ?? "")

  if (cnpj.length !== 14) {
    return NextResponse.json({ error: "CNPJ inválido" }, { status: 400 })
  }

  // Busca parceiro_id do usuário
  const { data: parceiro } = await supabase
    .from("parceiros")
    .select("id")
    .eq("usuario_id", user.id)
    .single()

  const parceiro_id = parceiro?.id
  if (!parceiro_id) {
    // Admin verifica globalmente
    const { data: cliente } = await supabase
      .from("clientes")
      .select("id, razao_social, parceiro_id")
      .eq("cnpj", cnpj)
      .maybeSingle()

    return NextResponse.json({ disponivel: !cliente, cliente })
  }

  const { data: check } = await supabase.rpc("verificar_cnpj_disponivel", {
    p_cnpj: cnpj,
    p_parceiro_id: parceiro_id,
  })

  return NextResponse.json(check)
  } catch (err: unknown) {
    console.error("[GET /api/indicacoes/cnpj]", err)
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro interno do servidor" },
      { status: 500 }
    )
  }
}
