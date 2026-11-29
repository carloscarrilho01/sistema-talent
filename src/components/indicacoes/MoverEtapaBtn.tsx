"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/Button"
import { Modal } from "@/components/ui/Modal"
import { ETAPAS_VENDA, LABEL_ETAPA, type EtapaIndicacao } from "@/types"
import { ChevronDown } from "lucide-react"

const MOTIVOS_PERDA = [
  { value: "preco",               label: "Preço" },
  { value: "timing",              label: "Timing" },
  { value: "sem_resposta",        label: "Sem resposta" },
  { value: "escolheu_concorrente",label: "Escolheu concorrente" },
  { value: "outro",               label: "Outro" },
]

interface Props {
  indicacaoId: string
  etapaAtual: EtapaIndicacao
}

export function MoverEtapaBtn({ indicacaoId, etapaAtual }: Props) {
  const router = useRouter()
  const [modal, setModal] = useState(false)
  const [etapaSelecionada, setEtapaSelecionada] = useState<EtapaIndicacao | "">("")
  const [motivoPerda, setMotivoPerda] = useState("")
  const [nota, setNota] = useState("")
  const [loading, setLoading] = useState(false)

  const etapasDisponiveis = ETAPAS_VENDA.filter((e) => e !== etapaAtual && e !== "indicada")

  async function mover() {
    if (!etapaSelecionada) return
    setLoading(true)
    await fetch(`/api/indicacoes/${indicacaoId}/etapa`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        etapa: etapaSelecionada,
        motivo_perda: motivoPerda || undefined,
        nota: nota || undefined,
      }),
    })
    setLoading(false)
    setModal(false)
    router.refresh()
  }

  return (
    <>
      <div className="bg-bg-white rounded-2xl border border-border p-4">
        <h3 className="text-sm font-semibold text-text-primary mb-3">Mover etapa</h3>
        <Button variant="secondary" size="sm" onClick={() => setModal(true)} className="w-full">
          <ChevronDown className="w-3.5 h-3.5" />
          Alterar etapa
        </Button>
      </div>

      <Modal open={modal} onClose={() => setModal(false)} title="Mover etapa">
        <div className="space-y-4">
          <p className="text-xs text-text-secondary">
            Etapa atual: <strong>{LABEL_ETAPA[etapaAtual]}</strong>
          </p>

          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-text-primary">Nova etapa *</label>
            <select
              value={etapaSelecionada}
              onChange={(e) => setEtapaSelecionada(e.target.value as EtapaIndicacao)}
              className="w-full px-3 py-2 rounded-lg border border-border bg-bg-white text-text-primary text-sm focus:outline-none focus:ring-2 focus:ring-accent"
            >
              <option value="">Selecionar...</option>
              {etapasDisponiveis.map((e) => (
                <option key={e} value={e}>{LABEL_ETAPA[e]}</option>
              ))}
            </select>
          </div>

          {etapaSelecionada === "perdida" && (
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-text-primary">Motivo da perda *</label>
              <select
                value={motivoPerda}
                onChange={(e) => setMotivoPerda(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border bg-bg-white text-text-primary text-sm focus:outline-none focus:ring-2 focus:ring-accent"
              >
                <option value="">Selecionar motivo...</option>
                {MOTIVOS_PERDA.map((m) => (
                  <option key={m.value} value={m.value}>{m.label}</option>
                ))}
              </select>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-text-primary">Nota (opcional)</label>
            <textarea
              rows={2}
              placeholder="Contexto sobre a mudança..."
              value={nota}
              onChange={(e) => setNota(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-border text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-accent resize-none"
            />
          </div>

          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => setModal(false)} className="flex-1">
              Cancelar
            </Button>
            <Button
              onClick={mover}
              loading={loading}
              disabled={!etapaSelecionada || (etapaSelecionada === "perdida" && !motivoPerda)}
              className="flex-1"
            >
              Confirmar
            </Button>
          </div>
        </div>
      </Modal>
    </>
  )
}
