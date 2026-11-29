"use client"

import { useState } from "react"
import { Button } from "@/components/ui/Button"
import { Modal } from "@/components/ui/Modal"
import { AlertTriangle } from "lucide-react"

interface Props {
  repasseId: string
  onContestado?: () => void
}

export function ContestarRepasseBtn({ repasseId, onContestado }: Props) {
  const [modal, setModal] = useState(false)
  const [motivo, setMotivo] = useState("")
  const [loading, setLoading] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  async function contestar() {
    if (!motivo.trim()) { setErro("Descreva o motivo da contestação."); return }
    setLoading(true)
    setErro(null)
    const res = await fetch(`/api/repasses/${repasseId}/contestar`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ motivo }),
    })
    setLoading(false)
    if (res.ok) {
      setModal(false)
      onContestado?.()
    } else {
      const data = await res.json()
      setErro(data.error ?? "Erro ao enviar contestação.")
    }
  }

  return (
    <>
      <button
        onClick={() => setModal(true)}
        className="text-xs text-text-muted hover:text-warning transition-colors underline underline-offset-2"
      >
        Contestar
      </button>

      <Modal open={modal} onClose={() => setModal(false)} title="Contestar repasse">
        <div className="space-y-4">
          <div className="flex gap-3 bg-warning-bg rounded-xl p-3">
            <AlertTriangle className="w-4 h-4 text-warning flex-shrink-0 mt-0.5" />
            <p className="text-sm text-text-secondary">
              Sua contestação será registrada e a talent.rh analisará o valor. Entre em contato
              diretamente se precisar de resposta rápida.
            </p>
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-text-primary">Motivo</label>
            <textarea
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
              placeholder="Descreva por que você acredita que o valor está incorreto…"
              rows={4}
              className="w-full px-3 py-2 rounded-lg border border-border bg-bg-white text-text-primary placeholder:text-text-muted text-sm focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent resize-none"
            />
            {erro && <p className="text-xs text-danger">{erro}</p>}
          </div>

          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => setModal(false)} className="flex-1">
              Cancelar
            </Button>
            <Button onClick={contestar} loading={loading} className="flex-1">
              Enviar contestação
            </Button>
          </div>
        </div>
      </Modal>
    </>
  )
}
