"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"

export default function ConfirmarConvitePage() {
  const router = useRouter()
  const supabase = createClient()

  const [etapa, setEtapa] = useState<"carregando" | "senha" | "erro" | "sucesso">("carregando")
  const [senha, setSenha] = useState("")
  const [confirmar, setConfirmar] = useState("")
  const [erro, setErro] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    // Extrai tokens do hash da URL (#access_token=...&refresh_token=...&type=invite)
    const hash = window.location.hash.substring(1)
    const params = new URLSearchParams(hash)
    const accessToken = params.get("access_token")
    const refreshToken = params.get("refresh_token")
    const type = params.get("type")

    if (!accessToken || !refreshToken || type !== "invite") {
      setEtapa("erro")
      return
    }

    // Estabelece a sessão do usuário convidado
    supabase.auth.setSession({ access_token: accessToken, refresh_token: refreshToken })
      .then(({ error }) => {
        if (error) { setEtapa("erro"); return }
        setEtapa("senha")
      })
  }, [])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setErro(null)

    if (senha.length < 8) {
      setErro("A senha precisa ter pelo menos 8 caracteres.")
      return
    }
    if (senha !== confirmar) {
      setErro("As senhas não coincidem.")
      return
    }

    setLoading(true)
    const { error } = await supabase.auth.updateUser({ password: senha })
    if (error) {
      setErro(error.message)
      setLoading(false)
      return
    }

    setEtapa("sucesso")
    setTimeout(() => router.push("/dashboard"), 1500)
  }

  if (etapa === "carregando") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-bg-base">
        <div className="text-sm text-text-muted">Verificando convite…</div>
      </div>
    )
  }

  if (etapa === "erro") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-bg-base px-4">
        <div className="bg-bg-white rounded-2xl border border-border p-8 max-w-sm w-full text-center space-y-3">
          <div className="text-sm font-semibold text-danger">Link inválido ou expirado</div>
          <p className="text-sm text-text-secondary">
            Este link de convite não é mais válido. Peça ao administrador para enviar um novo convite.
          </p>
        </div>
      </div>
    )
  }

  if (etapa === "sucesso") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-bg-base px-4">
        <div className="bg-bg-white rounded-2xl border border-border p-8 max-w-sm w-full text-center space-y-3">
          <div className="text-sm font-semibold text-success">Senha criada com sucesso!</div>
          <p className="text-sm text-text-secondary">Redirecionando para o portal…</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-bg-base px-4">
      <div className="bg-bg-white rounded-2xl border border-border p-8 max-w-sm w-full space-y-6">
        {/* Header */}
        <div>
          <div className="text-sm font-bold text-text-primary tracking-wide mb-1">talent.rh</div>
          <h1 className="text-lg font-semibold text-text-primary">Criar sua senha</h1>
          <p className="text-sm text-text-secondary mt-1">
            Defina uma senha para acessar o Portal de Parcerias.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-text-secondary">Nova senha</label>
            <input
              type="password"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              placeholder="Mínimo 8 caracteres"
              required
              className="w-full px-3 py-2 rounded-lg border border-border text-sm text-text-primary bg-bg-base focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-text-secondary">Confirmar senha</label>
            <input
              type="password"
              value={confirmar}
              onChange={(e) => setConfirmar(e.target.value)}
              placeholder="Repita a senha"
              required
              className="w-full px-3 py-2 rounded-lg border border-border text-sm text-text-primary bg-bg-base focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent"
            />
          </div>

          {erro && (
            <p className="text-xs text-danger bg-danger-bg rounded-lg px-3 py-2">{erro}</p>
          )}

          <button
            type="submit"
            disabled={loading || !senha || !confirmar}
            className="w-full py-2.5 rounded-lg bg-accent text-white text-sm font-semibold hover:bg-accent-hover transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? "Salvando…" : "Entrar no portal"}
          </button>
        </form>
      </div>
    </div>
  )
}
