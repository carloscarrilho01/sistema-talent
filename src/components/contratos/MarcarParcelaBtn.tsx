"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/Button"
import { Modal } from "@/components/ui/Modal"
import { formatarMoeda } from "@/lib/comissoes"
import { format } from "date-fns"

interface Props {
  parcelaId: string
  tipo: "entrada" | "saldo"
  valor: number
}

export function MarcarParcelaBtn({ parcelaId, tipo, valor }: Props) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [modal, setModal] = useState(false)
  const [data, setData] = useState(format(new Date(), "yyyy-MM-dd"))
  const [valorRecebido, setValorRecebido] = useState((valor / 100).toFixed(2))
  const [loading, setLoading] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  async function marcarRecebida() {
    setLoading(true)
    setErro(null)
    const res = await fetch(`/api/parcelas/${parcelaId}/recebido`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        recebido_em: data,
        valor_recebido: Math.round(parseFloat(valorRecebido) * 100),
      }),
    })
    setLoading(false)
    if (res.ok) {
      setModal(false)
      startTransition(() => router.refresh())
    } else {
      const d = await res.json()
      setErro(d.error ?? "Erro ao registrar parcela")
    }
  }

  return (
    <>
      <button
        onClick={() => setModal(true)}
        className="text-xs font-medium text-accent hover:text-accent-hover transition-colors underline underline-offset-2"
      >
        Marcar recebida
      </button>

      <Modal open={modal} onClose={() => { setModal(false); setErro(null) }} title={`Parcela de ${tipo === "entrada" ? "entrada" : "saldo"}`}>
        <div className="space-y-4">
          <p className="text-sm text-text-secondary">
            Valor esperado: <strong>{formatarMoeda(valor)}</strong>
          </p>

          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-text-primary">Valor recebido (R$)</label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={valorRecebido}
              onChange={(e) => setValorRecebido(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-border bg-bg-white text-text-primary text-sm focus:outline-none focus:ring-2 focus:ring-accent"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-text-primary">Data de recebimento</label>
            <input
              type="date"
              value={data}
              onChange={(e) => setData(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-border bg-bg-white text-text-primary text-sm focus:outline-none focus:ring-2 focus:ring-accent"
            />
          </div>

          {erro && <p className="text-xs text-danger">{erro}</p>}

          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => setModal(false)} className="flex-1">
              Cancelar
            </Button>
            <Button onClick={marcarRecebida} loading={loading || isPending} disabled={!valorRecebido || !data} className="flex-1">
              Confirmar
            </Button>
          </div>
        </div>
      </Modal>
    </>
  )
}
