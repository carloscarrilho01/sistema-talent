"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { ChevronRight } from "lucide-react"
import { LABEL_ETAPA, ETAPAS_VENDA, type EtapaIndicacao } from "@/types"

const FUNIL: EtapaIndicacao[] = [
  "indicada",
  "validada",
  "reuniao_diagnostico",
  "proposta_enviada",
  "negociacao",
  "fechada",
]

interface Props {
  indicacaoId: string
  etapaAtual: EtapaIndicacao
}

export function AvançarEtapaBtn({ indicacaoId, etapaAtual }: Props) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [loading, setLoading] = useState(false)

  const idx = FUNIL.indexOf(etapaAtual)
  const proxima = idx >= 0 && idx < FUNIL.length - 1 ? FUNIL[idx + 1] : null

  if (!proxima) return null

  async function avancar(e: React.MouseEvent) {
    e.preventDefault()
    e.stopPropagation()
    setLoading(true)
    await fetch(`/api/indicacoes/${indicacaoId}/etapa`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ etapa: proxima }),
    })
    setLoading(false)
    startTransition(() => router.refresh())
  }

  return (
    <button
      onClick={avancar}
      disabled={loading || isPending}
      title={`Avançar para ${LABEL_ETAPA[proxima]}`}
      className="flex items-center gap-1 px-2.5 py-1 rounded-lg border border-border text-xs font-medium text-text-secondary hover:border-accent hover:text-accent hover:bg-bg-surface disabled:opacity-40 transition-colors flex-shrink-0"
    >
      {loading || isPending ? (
        <span className="w-3.5 h-3.5 border border-current border-t-transparent rounded-full animate-spin" />
      ) : (
        <ChevronRight className="w-3.5 h-3.5" />
      )}
      <span className="hidden sm:inline">{LABEL_ETAPA[proxima]}</span>
    </button>
  )
}
