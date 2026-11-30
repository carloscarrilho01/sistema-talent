"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { Input } from "@/components/ui/Input"
import { Button } from "@/components/ui/Button"
import { Modal } from "@/components/ui/Modal"
import { fecharIndicacaoSchema, type FecharIndicacaoInput } from "@/lib/validacoes"
import { calcularFaixa, FAIXAS_PADRAO, reaisParaCentavos, formatarMoeda } from "@/lib/comissoes"
import { TrendingUp } from "lucide-react"

interface Props {
  indicacaoId: string
  clienteNome: string
}

export function FecharIndicacaoForm({ indicacaoId, clienteNome }: Props) {
  const router = useRouter()
  const [modal, setModal] = useState(false)
  const [loading, setLoading] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [preview, setPreview] = useState<{ percentual: number; repasseTotal: number } | null>(null)

  const { register, handleSubmit, formState: { errors }, watch } = useForm<FecharIndicacaoInput>({
    resolver: zodResolver(fecharIndicacaoSchema),
  })

  const valorWatch = watch("valor_total_reais")

  function calcPreview(valor: number) {
    if (!valor || valor <= 0) { setPreview(null); return }
    try {
      const { percentual, repasseTotal } = calcularFaixa(reaisParaCentavos(valor), FAIXAS_PADRAO)
      setPreview({ percentual, repasseTotal })
    } catch { setPreview(null) }
  }

  async function onSubmit(data: FecharIndicacaoInput) {
    setLoading(true)
    setErro(null)
    const res = await fetch("/api/contratos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ indicacao_id: indicacaoId, ...data }),
    })
    setLoading(false)
    if (res.ok) {
      setModal(false)
      router.refresh()
    } else {
      const json = await res.json().catch(() => ({}))
      setErro(json.error ?? "Erro ao registrar contrato. Tente novamente.")
    }
  }

  return (
    <>
      <Button onClick={() => setModal(true)} size="sm" className="w-full">
        <TrendingUp className="w-3.5 h-3.5" />
        Fechar contrato
      </Button>

      <Modal open={modal} onClose={() => setModal(false)} title={`Fechar contrato — ${clienteNome}`} size="lg">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Input
            label="Serviço *"
            placeholder="Ex: Recrutamento e Seleção"
            error={errors.servico?.message}
            {...register("servico")}
          />

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Nº de vagas"
              type="number"
              min={1}
              {...register("num_vagas", { valueAsNumber: true })}
            />
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-text-primary">
                Valor total (R$) *
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                placeholder="0,00"
                className={`w-full px-3 py-2 rounded-lg border bg-bg-white text-text-primary placeholder:text-text-muted text-sm focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent ${errors.valor_total_reais ? "border-danger" : "border-border"}`}
                {...register("valor_total_reais", {
                  valueAsNumber: true,
                  onChange: (e) => calcPreview(parseFloat(e.target.value)),
                })}
              />
              {errors.valor_total_reais && (
                <p className="text-xs text-danger">{errors.valor_total_reais.message}</p>
              )}
            </div>
          </div>

          {/* Preview de comissão */}
          {preview && (
            <div className="bg-success-bg rounded-xl p-3 flex items-center gap-3">
              <TrendingUp className="w-4 h-4 text-success flex-shrink-0" />
              <div className="text-sm">
                <span className="font-medium text-success">
                  Repasse previsto: {formatarMoeda(preview.repasseTotal)}
                </span>
                <span className="text-text-secondary ml-2">({preview.percentual}%)</span>
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Data de assinatura *"
              type="date"
              error={errors.data_assinatura?.message}
              {...register("data_assinatura")}
            />
            <Input
              label="Previsão de conclusão"
              type="date"
              {...register("previsao_conclusao")}
            />
          </div>

          {erro && (
            <p className="text-xs text-danger bg-danger/10 rounded-lg px-3 py-2">{erro}</p>
          )}

          <div className="flex gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setModal(false)} className="flex-1">
              Cancelar
            </Button>
            <Button type="submit" loading={loading} className="flex-1">
              Fechar contrato
            </Button>
          </div>
        </form>
      </Modal>
    </>
  )
}
