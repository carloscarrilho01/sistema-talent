import { cache } from "react"
import { createClient } from "@/lib/supabase/server"
import { redirect } from "next/navigation"
import type { Usuario, Perfil } from "@/types"

export const getUsuarioAtual = cache(async (): Promise<Usuario | null> => {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const { data: usuario } = await supabase
    .from("usuarios")
    .select("*")
    .eq("id", user.id)
    .single()

  return usuario
})

export async function requireAuth(): Promise<Usuario> {
  const usuario = await getUsuarioAtual()
  if (!usuario) redirect("/login")
  return usuario
}

export async function requireAdmin(): Promise<Usuario> {
  const usuario = await requireAuth()
  if (usuario.perfil !== "admin") redirect("/dashboard")
  return usuario
}

export async function requirePerfil(perfil: Perfil): Promise<Usuario> {
  const usuario = await requireAuth()
  if (usuario.perfil !== perfil) redirect("/dashboard")
  return usuario
}
