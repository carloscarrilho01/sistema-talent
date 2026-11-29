"use client"

import { useState } from "react"
import { createClient } from "@/lib/supabase/client"
import { useRouter } from "next/navigation"

export default function LoginPage() {
  const [email, setEmail] = useState("")
  const [senha, setSenha] = useState("")
  const [modo, setModo] = useState<"senha" | "magico">("senha")
  const [loading, setLoading] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [sucesso, setSucesso] = useState(false)
  const router = useRouter()

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setErro(null)
    setLoading(true)
    const supabase = createClient()

    try {
      if (modo === "senha") {
        const { error } = await supabase.auth.signInWithPassword({ email, password: senha })
        if (error) throw error
        router.push("/dashboard")
        router.refresh()
      } else {
        const { error } = await supabase.auth.signInWithOtp({
          email,
          options: { emailRedirectTo: `${window.location.origin}/dashboard` },
        })
        if (error) throw error
        setSucesso(true)
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Erro ao fazer login"
      if (msg.includes("Invalid login credentials")) {
        setErro("E-mail ou senha incorretos.")
      } else {
        setErro(msg)
      }
    } finally {
      setLoading(false)
    }
  }

  if (sucesso) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-bg-base p-4">
        <div className="w-full max-w-sm text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-success-bg flex items-center justify-center mx-auto text-success text-2xl">
            ✓
          </div>
          <h2 className="text-lg font-semibold text-text-primary">Link enviado!</h2>
          <p className="text-text-secondary text-sm">
            Verifique sua caixa de entrada em <strong>{email}</strong> e clique no link para entrar.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-bg-base p-4">
      <div className="w-full max-w-sm space-y-8">
        {/* Logo / Marca */}
        <div className="text-center space-y-1">
          <div className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-accent text-white text-sm font-bold mb-3">
            t
          </div>
          <h1 className="text-xl font-semibold text-text-primary">Portal de Parcerias</h1>
          <p className="text-sm text-text-secondary">talent.rh</p>
        </div>

        {/* Card */}
        <div className="bg-bg-white rounded-2xl border border-border p-6 shadow-card space-y-5">
          {/* Toggle modo */}
          <div className="flex rounded-lg border border-border p-1 gap-1">
            <button
              type="button"
              onClick={() => setModo("senha")}
              className={`flex-1 rounded-md py-1.5 text-sm font-medium transition-colors ${
                modo === "senha"
                  ? "bg-accent text-white"
                  : "text-text-secondary hover:text-text-primary"
              }`}
            >
              Senha
            </button>
            <button
              type="button"
              onClick={() => setModo("magico")}
              className={`flex-1 rounded-md py-1.5 text-sm font-medium transition-colors ${
                modo === "magico"
                  ? "bg-accent text-white"
                  : "text-text-secondary hover:text-text-primary"
              }`}
            >
              Link mágico
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="email" className="block text-sm font-medium text-text-primary">
                E-mail
              </label>
              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="voce@exemplo.com"
                className="w-full px-3 py-2 rounded-lg border border-border bg-bg-white text-text-primary placeholder:text-text-muted text-sm focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent"
              />
            </div>

            {modo === "senha" && (
              <div className="space-y-1.5">
                <label htmlFor="senha" className="block text-sm font-medium text-text-primary">
                  Senha
                </label>
                <input
                  id="senha"
                  type="password"
                  required
                  autoComplete="current-password"
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3 py-2 rounded-lg border border-border bg-bg-white text-text-primary placeholder:text-text-muted text-sm focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent"
                />
              </div>
            )}

            {erro && (
              <p className="text-sm text-danger bg-danger-bg rounded-lg px-3 py-2">{erro}</p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-lg bg-accent text-white text-sm font-medium hover:bg-accent-hover disabled:opacity-50 transition-colors"
            >
              {loading
                ? "Entrando…"
                : modo === "senha"
                ? "Entrar"
                : "Enviar link"}
            </button>
          </form>
        </div>

        <p className="text-center text-xs text-text-muted">
          Acesso restrito — apenas usuários cadastrados pela talent.rh.
        </p>
      </div>
    </div>
  )
}
