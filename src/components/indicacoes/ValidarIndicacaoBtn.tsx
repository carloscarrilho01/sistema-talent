"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/Button"
import { Modal } from "@/components/ui/Modal"
import { CheckCircle, XCircle } from "lucide-react"

interface Props { indicacaoId: string }

export function ValidarIndicacaoBtn({ indicacaoId }: Props) {
  const router = useRouter()
  const [modalRecusa, setModalRecusa] = useState(false)
  const [motivo, setMotivo] = useState("")
  const [loading, setLoading] = useState(false)

  async function validar() {
    setLoading(true)
    await fetch(`/api/indicacoes/${indicacaoId}/etapa`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ etapa: "validada", nota: "Indicação validada pela talent.rh." }),
    })
    setLoading(false)
    router.refresh()
  }

  async function recusar() {
    if (!motivo.trim()) return
    setLoading(true)
    await fetch(`/api/indicacoes/${indicacaoId}/validar`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ aceitar: false, motivo }),
    })
    setLoading(false)
    setModalRecusa(false)
    router.refresh()
  }

  return (
    <>
      <div className="bg-bg-white rounded-2xl border border-border p-4 space-y-3">
        <h3 className="text-sm font-semibold text-text-primary">Validar indicação</h3>
        <p className="text-xs text-text-secondary">
          Confirme que esta empresa ainda não estava em contato com a talent.rh antes desta indicação.
        </p>
        <div className="flex gap-2">
          <Button
            onClick={validar}
            loading={loading}
            size="sm"
            className="flex-1"
          >
            <CheckCircle className="w-3.5 h-3.5" />
            Validar
          </Button>
          <Button
            onClick={() => setModalRecusa(true)}
            variant="secondary"
            size="sm"
            className="flex-1"
          >
            <XCircle className="w-3.5 h-3.5" />
            Recusar
          </Button>
        </div>
      </div>

      <Modal open={modalRecusa} onClose={() => setModalRecusa(false)} title="Recusar indicação">
        <div className="space-y-4">
          <p className="text-sm text-text-secondary">
            Informe o motivo da recusa. O parceiro será notificado.
          </p>
          <textarea
            rows={3}
            placeholder="Ex: Empresa já estava em negociação conosco..."
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-border text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-accent resize-none"
          />
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => setModalRecusa(false)} className="flex-1">
              Cancelar
            </Button>
            <Button
              variant="danger"
              onClick={recusar}
              loading={loading}
              disabled={!motivo.trim()}
              className="flex-1"
            >
              Confirmar recusa
            </Button>
          </div>
        </div>
      </Modal>
    </>
  )
}
