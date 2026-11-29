"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { ChevronRight, AlertTriangle, Check } from "lucide-react"
import { LABEL_ETAPA, type EtapaIndicacao } from "@/types"

const FUNIL: EtapaIndicacao[] = [
  "indicada",
  "validada",
  "reuniao_diagnostico",
  "proposta_enviada",
  "negociacao",
  "fechada",
]

const LABEL_CURTO: Record<EtapaIndicacao, string> = {
  indicada: "Indicada",
  validada: "Validada",
  reuniao_diagnostico: "Reunião",
  proposta_enviada: "Proposta",
  negociacao: "Negociação",
  fechada: "Fechada",
  perdida: "Perdida",
}

const MOTIVOS_PERDA = [
  { value: "preco", label: "Preço" },
  { value: "timing", label: "Timing" },
  { value: "sem_resposta", label: "Sem resposta" },
  { value: "escolheu_concorrente", label: "Escolheu concorrente" },
  { value: "outro", label: "Outro" },
]

interface Props {
  indicacaoId: string
  etapaAtual: EtapaIndicacao
}

export function EtapaActions({ indicacaoId, etapaAtual }: Props) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [confirmando, setConfirmando] = useState<EtapaIndicacao | null>(null)
  const [modoPerdida, setModoPerdida] = useState(false)
  const [motivoPerda, setMotivoPerda] = useState("")
  const [loading, setLoading] = useState(false)

  const idxAtual = FUNIL.indexOf(etapaAtual)
  const isFinalizado = etapaAtual === "fechada" || etapaAtual === "perdida"
  const proximaEtapa = !isFinalizado && idxAtual < FUNIL.length - 1
    ? FUNIL[idxAtual + 1]
    : null

  async function moverPara(etapa: EtapaIndicacao, motivo?: string) {
    setLoading(true)
    await fetch(`/api/indicacoes/${indicacaoId}/etapa`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        etapa,
        motivo_perda: motivo || undefined,
      }),
    })
    setLoading(false)
    setConfirmando(null)
    setModoPerdida(false)
    setMotivoPerda("")
    startTransition(() => router.refresh())
  }

  function handleStepClick(etapa: EtapaIndicacao) {
    const idxClicado = FUNIL.indexOf(etapa)
    if (idxClicado <= idxAtual) return // não volta atrás via stepper
    if (etapa === etapaAtual) return
    // avanço de 1 etapa: direto sem confirmar
    if (idxClicado === idxAtual + 1) {
      moverPara(etapa)
    } else {
      // pulo maior: pede confirmação inline
      setConfirmando(etapa)
    }
  }

  return (
    <div className="bg-bg-white rounded-2xl border border-border overflow-hidden">
      {/* ── Pipeline stepper ── */}
      <div className="p-4 border-b border-border">
        <div className="flex items-center gap-0">
          {FUNIL.map((etapa, i) => {
            const idxEtapa = FUNIL.indexOf(etapa)
            const feito = idxEtapa < idxAtual
            const atual = etapa === etapaAtual
            const futuro = idxEtapa > idxAtual
            const ultimo = i === FUNIL.length - 1

            return (
              <div key={etapa} className="flex items-center flex-1 min-w-0">
                <button
                  onClick={() => handleStepClick(etapa)}
                  disabled={!futuro || isFinalizado || loading || isPending}
                  title={LABEL_ETAPA[etapa]}
                  className={`flex flex-col items-center gap-1 group flex-1 min-w-0 disabled:cursor-default ${
                    futuro && !isFinalizado ? "cursor-pointer" : ""
                  }`}
                >
                  {/* Círculo */}
                  <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all text-[10px] font-bold ${
                    feito
                      ? "bg-accent border-accent text-white"
                      : atual
                      ? "bg-accent border-accent text-white ring-4 ring-accent/20"
                      : "bg-bg-base border-border text-text-muted group-hover:border-accent/50"
                  }`}>
                    {feito ? <Check className="w-3 h-3" /> : i + 1}
                  </div>
                  {/* Label */}
                  <span className={`text-[9px] font-medium leading-tight text-center truncate w-full px-0.5 ${
                    atual ? "text-accent" : feito ? "text-text-secondary" : "text-text-muted"
                  }`}>
                    {LABEL_CURTO[etapa]}
                  </span>
                </button>

                {/* Linha conectora */}
                {!ultimo && (
                  <div className={`h-0.5 flex-shrink-0 w-3 mb-4 ${
                    feito || atual ? "bg-accent" : "bg-border"
                  }`} />
                )}
              </div>
            )
          })}
        </div>
      </div>

      {/* ── Ações rápidas ── */}
      <div className="p-4 space-y-2">
        {/* Confirmação inline para pulos maiores */}
        {confirmando && (
          <div className="p-3 rounded-lg bg-warning-bg border border-warning/30 space-y-2">
            <p className="text-xs text-amber-text font-medium">
              Pular para <strong>{LABEL_ETAPA[confirmando]}</strong>?
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setConfirmando(null)}
                className="flex-1 py-1.5 rounded-md border border-border text-xs font-medium text-text-secondary hover:bg-bg-base transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={() => moverPara(confirmando)}
                disabled={loading}
                className="flex-1 py-1.5 rounded-md bg-accent text-white text-xs font-medium hover:bg-accent-hover disabled:opacity-50 transition-colors"
              >
                {loading ? "…" : "Confirmar"}
              </button>
            </div>
          </div>
        )}

        {/* Avançar para próxima etapa — 1 clique */}
        {proximaEtapa && !isFinalizado && !confirmando && !modoPerdida && (
          <button
            onClick={() => moverPara(proximaEtapa)}
            disabled={loading || isPending}
            className="w-full flex items-center justify-between px-4 py-2.5 rounded-xl bg-accent text-white text-sm font-medium hover:bg-accent-hover disabled:opacity-50 transition-colors"
          >
            <span>Avançar</span>
            <span className="flex items-center gap-1 text-white/80 text-xs">
              {LABEL_ETAPA[proximaEtapa]}
              <ChevronRight className="w-3.5 h-3.5" />
            </span>
          </button>
        )}

        {/* Marcar como perdida */}
        {!isFinalizado && !confirmando && (
          modoPerdida ? (
            <div className="space-y-2">
              <select
                value={motivoPerda}
                onChange={(e) => setMotivoPerda(e.target.value)}
                autoFocus
                className="w-full px-3 py-2 rounded-lg border border-border bg-bg-white text-text-primary text-sm focus:outline-none focus:ring-2 focus:ring-danger"
              >
                <option value="">Motivo da perda…</option>
                {MOTIVOS_PERDA.map((m) => (
                  <option key={m.value} value={m.value}>{m.label}</option>
                ))}
              </select>
              <div className="flex gap-2">
                <button
                  onClick={() => { setModoPerdida(false); setMotivoPerda("") }}
                  className="flex-1 py-1.5 rounded-md border border-border text-xs font-medium text-text-secondary hover:bg-bg-base transition-colors"
                >
                  Cancelar
                </button>
                <button
                  onClick={() => moverPara("perdida", motivoPerda)}
                  disabled={!motivoPerda || loading}
                  className="flex-1 py-1.5 rounded-md bg-danger text-white text-xs font-medium hover:bg-red-700 disabled:opacity-50 transition-colors"
                >
                  {loading ? "…" : "Confirmar perda"}
                </button>
              </div>
            </div>
          ) : (
            <button
              onClick={() => setModoPerdida(true)}
              className="w-full flex items-center justify-center gap-1.5 py-2 rounded-xl border border-border text-xs font-medium text-text-secondary hover:border-danger hover:text-danger transition-colors"
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              Marcar como perdida
            </button>
          )
        )}

        {/* Estado final */}
        {isFinalizado && (
          <p className="text-center text-xs text-text-muted py-1">
            {etapaAtual === "fechada" ? "Indicação fechada" : `Perdida — ${LABEL_ETAPA[etapaAtual]}`}
          </p>
        )}
      </div>
    </div>
  )
}
