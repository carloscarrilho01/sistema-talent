"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Card } from "@/components/ui/Card"
import { Badge } from "@/components/ui/Badge"
import { Input } from "@/components/ui/Input"
import { Button } from "@/components/ui/Button"
import { format } from "date-fns"
import { ptBR } from "date-fns/locale"
import { UserPlus, AlertCircle, CheckCircle } from "lucide-react"
import type { Parceiro } from "@/types"

type ParceiroComUsuario = Parceiro & {
  usuario: { id: string; nome: string; email: string; ativo: boolean } | null
}

interface Props {
  parceiros: ParceiroComUsuario[]
}

export function ParceirosConfig({ parceiros }: Props) {
  const router = useRouter()
  const [mostrarForm, setMostrarForm] = useState(false)
  const [nome, setNome] = useState("")
  const [email, setEmail] = useState("")
  const [loading, setLoading] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [sucesso, setSucesso] = useState(false)

  async function handleConvidar(e: React.FormEvent) {
    e.preventDefault()
    setErro(null)
    setSucesso(false)
    setLoading(true)

    try {
      const res = await fetch("/api/parceiros", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nome, email }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? "Erro ao convidar parceiro")
      setSucesso(true)
      setNome("")
      setEmail("")
      setMostrarForm(false)
      router.refresh()
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Erro desconhecido")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-3">
      {/* Lista de parceiros */}
      {parceiros.length === 0 ? (
        <Card>
          <p className="text-sm text-text-muted text-center py-4">Nenhum parceiro cadastrado.</p>
        </Card>
      ) : (
        <Card padding={false}>
          <div className="divide-y divide-border">
            {parceiros.map((p) => (
              <div key={p.id} className="flex items-center gap-4 px-5 py-4">
                <div className="w-9 h-9 rounded-xl bg-bg-base border border-border flex items-center justify-center text-sm font-semibold text-text-secondary flex-shrink-0">
                  {(p.usuario?.nome ?? p.nome)?.[0]?.toUpperCase() ?? "?"}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-text-primary">{p.usuario?.nome ?? p.nome}</span>
                    <Badge variant={p.usuario?.ativo ? "success" : "default"}>
                      {p.usuario?.ativo ? "Ativo" : "Aguardando confirmação"}
                    </Badge>
                  </div>
                  <div className="text-xs text-text-muted">{p.usuario?.email}</div>
                  {p.chave_pix && (
                    <div className="text-xs text-text-muted mt-0.5">PIX: {p.chave_pix}</div>
                  )}
                </div>
                <div className="text-right flex-shrink-0">
                  <div className="text-xs text-text-muted">Desde</div>
                  <div className="text-xs font-medium text-text-secondary">
                    {format(new Date(p.inicio_parceria), "MMM yyyy", { locale: ptBR })}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Feedback de sucesso */}
      {sucesso && (
        <div className="flex items-center gap-2 p-3 rounded-lg bg-success-bg text-success text-sm">
          <CheckCircle className="w-4 h-4 flex-shrink-0" />
          Convite enviado! O parceiro receberá um e-mail para configurar a senha.
        </div>
      )}

      {/* Formulário de convite */}
      {mostrarForm ? (
        <Card>
          <form onSubmit={handleConvidar} className="space-y-4">
            <h3 className="text-sm font-semibold text-text-primary">Convidar novo parceiro</h3>
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Nome *"
                placeholder="Nome do parceiro"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                required
              />
              <Input
                label="E-mail *"
                type="email"
                placeholder="parceiro@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            {erro && (
              <div className="flex items-center gap-2 p-3 rounded-lg bg-danger-bg text-danger text-sm">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                {erro}
              </div>
            )}
            <div className="flex gap-2 justify-end">
              <Button
                type="button"
                variant="secondary"
                onClick={() => { setMostrarForm(false); setErro(null) }}
              >
                Cancelar
              </Button>
              <Button type="submit" loading={loading} disabled={!nome.trim() || !email.trim()}>
                Enviar convite
              </Button>
            </div>
          </form>
        </Card>
      ) : (
        <button
          onClick={() => { setMostrarForm(true); setSucesso(false) }}
          className="inline-flex items-center gap-2 text-sm font-medium text-accent hover:text-accent-hover transition-colors"
        >
          <UserPlus className="w-4 h-4" />
          Convidar parceiro
        </button>
      )}
    </div>
  )
}
