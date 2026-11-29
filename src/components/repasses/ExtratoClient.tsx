"use client"

import { useState } from "react"
import { formatarMoeda } from "@/lib/comissoes"
import { format } from "date-fns"
import { ptBR } from "date-fns/locale"
import { RepasseBadge } from "@/components/ui/StatusBadge"
import { ComprovanteModal } from "./ComprovanteModal"
import { ContestarRepasseBtn } from "./ContestarRepasseBtn"
import { ChevronDown, ChevronUp, Receipt } from "lucide-react"
import { MarcarRepaseBtn } from "./MarcarRepaseBtn"
import type { StatusRepasse } from "@/types"

interface RepasseItem {
  id: string
  valor: number
  status: StatusRepasse
  ajuste_motivo: string | null
  parcela: {
    tipo: "entrada" | "saldo"
    recebido_em: string | null
    valor_recebido: number | null
  }
  contrato: {
    id: string
    servico: string
    valor_total: number
    faixa_percentual: number
    data_assinatura: string
    cliente_nome: string
  }
  pagamento: {
    id: string
    data: string
    valor_total: number
    comprovante_url: string | null
  } | null
}

interface GrupoMes {
  mes: string         // "2025-11"
  label: string       // "Novembro 2025"
  repasses: RepasseItem[]
  totalPrevisto: number
  totalLiberado: number
  totalPago: number
}

interface Props {
  grupos: GrupoMes[]
  isParceiro: boolean
  isAdmin?: boolean
}

export function ExtratoClient({ grupos, isParceiro, isAdmin }: Props) {
  const [expandido, setExpandido] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {}
    if (grupos[0]) init[grupos[0].mes] = true
    return init
  })
  const [comprovante, setComprovante] = useState<RepasseItem["pagamento"] | null>(null)

  if (!grupos.length) {
    return (
      <div className="text-center py-16 text-text-muted text-sm">
        Nenhuma comissão registrada ainda.
      </div>
    )
  }

  return (
    <>
      <div className="space-y-3">
        {grupos.map((grupo) => {
          const aberto = expandido[grupo.mes] ?? false
          return (
            <div key={grupo.mes} className="bg-bg-white rounded-2xl border border-border shadow-card overflow-hidden">
              {/* Cabeçalho do mês */}
              <button
                onClick={() => setExpandido((prev) => ({ ...prev, [grupo.mes]: !aberto }))}
                className="w-full flex items-center justify-between px-5 py-4 hover:bg-bg-surface transition-colors"
              >
                <div className="flex items-center gap-3">
                  <span className="font-semibold text-text-primary text-sm">{grupo.label}</span>
                  <span className="text-xs text-text-muted">
                    {grupo.repasses.length} repasse{grupo.repasses.length !== 1 ? "s" : ""}
                  </span>
                </div>
                <div className="flex items-center gap-4">
                  <div className="hidden sm:flex items-center gap-4 text-xs">
                    {grupo.totalPrevisto > 0 && (
                      <span className="text-text-muted">
                        Previsto: <strong className="text-text-secondary">{formatarMoeda(grupo.totalPrevisto)}</strong>
                      </span>
                    )}
                    {grupo.totalLiberado > 0 && (
                      <span className="text-text-muted">
                        Liberado: <strong className="text-warning">{formatarMoeda(grupo.totalLiberado)}</strong>
                      </span>
                    )}
                    {grupo.totalPago > 0 && (
                      <span className="text-text-muted">
                        Pago: <strong className="text-success">{formatarMoeda(grupo.totalPago)}</strong>
                      </span>
                    )}
                  </div>
                  {aberto ? (
                    <ChevronUp className="w-4 h-4 text-text-muted" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-text-muted" />
                  )}
                </div>
              </button>

              {/* Lista de repasses */}
              {aberto && (
                <div className="divide-y divide-border border-t border-border">
                  {grupo.repasses.map((r) => (
                    <div key={r.id} className="px-5 py-4 flex flex-col sm:flex-row sm:items-center gap-3">
                      <div className="flex-1 min-w-0 space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-text-primary truncate">
                            {r.contrato.cliente_nome}
                          </span>
                          <span className="text-xs text-text-muted">·</span>
                          <span className="text-xs text-text-muted capitalize">
                            {r.parcela.tipo === "entrada" ? "Entrada (50%)" : "Saldo (50%)"}
                          </span>
                        </div>
                        <div className="text-xs text-text-muted">
                          {r.contrato.servico} · {r.contrato.faixa_percentual}% sobre{" "}
                          {formatarMoeda(r.contrato.valor_total)}
                        </div>
                        {r.parcela.recebido_em && (
                          <div className="text-xs text-text-muted">
                            Parcela recebida em{" "}
                            {format(new Date(r.parcela.recebido_em), "dd/MM/yyyy")}
                          </div>
                        )}
                        {r.ajuste_motivo && (
                          <div className="text-xs text-warning mt-1 italic">{r.ajuste_motivo}</div>
                        )}
                      </div>

                      <div className="flex items-center gap-3 sm:gap-4 flex-shrink-0">
                        <div className="text-right">
                          <div className="text-sm font-semibold text-text-primary">
                            {formatarMoeda(r.valor)}
                          </div>
                          {r.pagamento && (
                            <div className="text-xs text-text-muted">
                              pago em {format(new Date(r.pagamento.data), "dd/MM/yy")}
                            </div>
                          )}
                        </div>

                        <RepasseBadge status={r.status} />

                        <div className="flex items-center gap-2">
                          {r.pagamento && (
                            <button
                              onClick={() => setComprovante(r.pagamento)}
                              className="text-text-muted hover:text-text-primary transition-colors"
                              title="Ver comprovante"
                            >
                              <Receipt className="w-4 h-4" />
                            </button>
                          )}
                          {isAdmin && r.status === "liberado" && (
                            <MarcarRepaseBtn repasseId={r.id} valor={r.valor} />
                          )}
                          {isParceiro && (r.status === "pago" || r.status === "liberado") && (
                            <ContestarRepasseBtn repasseId={r.id} />
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )
        })}
      </div>

      <ComprovanteModal
        open={!!comprovante}
        onClose={() => setComprovante(null)}
        comprovante={comprovante}
      />
    </>
  )
}
