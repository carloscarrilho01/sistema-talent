"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { Modal } from "@/components/ui/Modal"
import { Button } from "@/components/ui/Button"
import { formatarMoeda } from "@/lib/comissoes"
import { CheckCircle } from "lucide-react"
import { format } from "date-fns"

interface Props {
  repasseId: string
  valor: number
}

export function MarcarRepaseBtn({ repasseId, valor }: Props) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [modal, setModal] = useState(false)
  const [data, setData] = useState(format(new Date(), "yyyy-MM-dd"))
  const [loading, setLoading] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  async function pagar() {
    setLoading(true)
    setErro(null)
    const res = await fetch(`/api/repasses/${repasseId}/pago`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ data_pagamento: data }),
    })
    setLoading(false)
    if (res.ok) {
      setModal(false)
      startTransition(() => router.refresh())
    } else {
      const d = await res.json()
      setErro(d.error ?? "Erro ao registrar pagamento")
    }
  }

  return (
    <>
      <button
        onClick={() => setModal(true)}
        className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-success-bg text-success text-xs font-medium hover:bg-success/20 transition-colors"
      >
        <CheckCircle className="w-3 h-3" />
        Pagar
      </button>

      <Modal open={modal} onClose={() => { setModal(false); setErro(null) }} title="Registrar pagamento">
        <div className="space-y-4">
          <div className="bg-success-bg rounded-xl p-3 text-center">
            <div className="text-xs text-text-secondary mb-1">Valor a pagar</div>
            <div className="text-xl font-bold text-success">{formatarMoeda(valor)}</div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-text-primary">Data do pagamento</label>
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
            <Button onClick={pagar} loading={loading || isPending} className="flex-1">
              Confirmar pagamento
            </Button>
          </div>
        </div>
      </Modal>
    </>
  )
}
