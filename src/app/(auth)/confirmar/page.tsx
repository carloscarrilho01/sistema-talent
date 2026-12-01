"use client"

import { useEffect, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { Suspense } from "react"

function ConfirmarConvite() {
  const router = useRouter()
  const params = useSearchParams()
  const supabase = createClient()

  const uid = params.get("uid")
  const exp = params.get("exp")
  const sig = params.get("sig")

  const [etapa, setEtapa] = useState<"senha" | "erro" | "sucesso">("senha")
  const [senha, setSenha] = useState("")
  const [confirmar, setConfirmar] = useState("")
  const [erro, setErro] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!uid || !exp || !sig) {
      setEtapa("erro")
      setErro("Link de convite inválido.")
    }
  }, [uid, exp, sig])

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

    // 1. Valida token e define senha no servidor
    const res = await fetch("/api/auth/confirmar", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ uid, exp: Number(exp), sig, password: senha }),
    })

    const data = await res.json()

    if (!res.ok) {
      setErro(data.error ?? "Erro ao criar senha.")
      setLoading(false)
      return
    }

    // 2. Faz login com as credenciais recém-criadas
    const { error: loginError } = await supabase.auth.signInWithPassword({
      email: data.email,
      password: senha,
    })

    if (loginError) {
      setErro("Senha criada, mas houve um erro ao entrar. Faça login manualmente.")
      setLoading(false)
      return
    }

    setEtapa("sucesso")
    setTimeout(() => router.push("/dashboard"), 1500)
  }

  if (etapa === "erro") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-bg-base px-4">
        <div className="bg-bg-white rounded-2xl border border-border p-8 max-w-sm w-full text-center space-y-3">
          <div className="text-sm font-semibold text-danger">Link inválido ou expirado</div>
          <p className="text-sm text-text-secondary">
            {erro ?? "Peça ao administrador para enviar um novo convite."}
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
            <p className="text-xs text-danger bg-danger/10 rounded-lg px-3 py-2">{erro}</p>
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

export default function ConfirmarConvitePage() {
  return (
    <Suspense>
      <ConfirmarConvite />
    </Suspense>
  )
}
