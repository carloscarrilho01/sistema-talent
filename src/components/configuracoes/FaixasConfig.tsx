"use client"

import { useState, useTransition } from "react"
import { Card } from "@/components/ui/Card"
import { Button } from "@/components/ui/Button"
import { formatarMoeda } from "@/lib/comissoes"
import { Pencil, Check, X } from "lucide-react"
import type { FaixaRepasse } from "@/types"

interface Props {
  faixas: FaixaRepasse[]
}

export function FaixasConfig({ faixas }: Props) {
  const [editando, setEditando] = useState<string | null>(null)
  const [valores, setValores] = useState<Record<string, number>>({})
  const [isPending, startTransition] = useTransition()
  const [erro, setErro] = useState<string | null>(null)
  const [lista, setLista] = useState(faixas)

  function iniciarEdicao(faixa: FaixaRepasse) {
    setEditando(faixa.id)
    setValores((v) => ({ ...v, [faixa.id]: faixa.percentual }))
    setErro(null)
  }

  function cancelar() {
    setEditando(null)
    setErro(null)
  }

  function salvar(faixa: FaixaRepasse) {
    const novoPercentual = valores[faixa.id]
    if (!novoPercentual || novoPercentual < 1 || novoPercentual > 100) {
      setErro("Percentual deve estar entre 1 e 100.")
      return
    }
    startTransition(async () => {
      const res = await fetch(`/api/configuracoes/faixas/${faixa.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ percentual: novoPercentual }),
      })
      if (res.ok) {
        setLista((prev) => prev.map((f) => f.id === faixa.id ? { ...f, percentual: novoPercentual } : f))
        setEditando(null)
      } else {
        const data = await res.json()
        setErro(data.error ?? "Erro ao salvar.")
      }
    })
  }

  return (
    <Card padding={false}>
      <div className="divide-y divide-border">
        {lista.map((faixa) => (
          <div key={faixa.id} className="flex items-center gap-3 px-5 py-3.5">
            <div className="flex-1 text-sm text-text-secondary">
              {formatarMoeda(faixa.valor_minimo)}
              {" — "}
              {faixa.valor_maximo ? formatarMoeda(faixa.valor_maximo) : "acima"}
            </div>

            {editando === faixa.id ? (
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    min={1}
                    max={100}
                    step={1}
                    value={valores[faixa.id] ?? faixa.percentual}
                    onChange={(e) =>
                      setValores((v) => ({ ...v, [faixa.id]: parseFloat(e.target.value) }))
                    }
                    className="w-16 px-2 py-1 rounded-lg border border-border text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-accent text-center"
                  />
                  <span className="text-sm text-text-secondary">%</span>
                </div>
                <button
                  onClick={() => salvar(faixa)}
                  disabled={isPending}
                  className="text-success hover:text-success/80 transition-colors"
                >
                  <Check className="w-4 h-4" />
                </button>
                <button onClick={cancelar} className="text-text-muted hover:text-danger transition-colors">
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <span className="text-sm font-semibold text-text-primary">{faixa.percentual}%</span>
                <button
                  onClick={() => iniciarEdicao(faixa)}
                  className="text-text-muted hover:text-text-primary transition-colors"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
      {erro && <p className="px-5 py-3 text-xs text-danger border-t border-border">{erro}</p>}
    </Card>
  )
}
