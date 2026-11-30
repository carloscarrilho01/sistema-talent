"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { Input } from "@/components/ui/Input"
import { Button } from "@/components/ui/Button"
import { fecharIndicacaoSchema, type FecharIndicacaoInput } from "@/lib/validacoes"
import { calcularFaixa, FAIXAS_PADRAO, reaisParaCentavos, formatarMoeda } from "@/lib/comissoes"
import { TrendingUp } from "lucide-react"

interface Props {
  indicacaoId: string
  clienteNome: string
}

export function FecharIndicacaoForm({ indicacaoId, clienteNome }: Props) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [preview, setPreview] = useState<{ percentual: number; repasseTotal: number } | null>(null)

  const { register, handleSubmit, formState: { errors } } = useForm<FecharIndicacaoInput>({
    resolver: zodResolver(fecharIndicacaoSchema),
  })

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
    try {
      const res = await fetch("/api/contratos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ indicacao_id: indicacaoId, ...data }),
      })
      if (res.ok) {
        router.push(`/indicacoes/${indicacaoId}`)
      } else {
        const json = await res.json().catch(() => ({}))
        let msg: string
        if (typeof json.error === "string") {
          msg = json.error
        } else if (typeof json.error?.message === "string") {
          msg = json.error.message
        } else {
          msg = JSON.stringify(json.error) || "Erro ao registrar contrato."
        }
        setErro(msg)
      }
    } catch {
      setErro("Erro de rede. Verifique sua conexão e tente novamente.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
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
          error={errors.num_vagas?.message}
          {...register("num_vagas", {
            setValueAs: (v) => (v === "" || v === null || v === undefined) ? undefined : parseInt(v, 10),
          })}
        />
        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-text-primary">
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

      {preview && (
        <div className="bg-success-bg rounded-xl p-3 flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-success flex-shrink-0" />
          <span className="text-xs font-medium text-success">
            Repasse previsto: {formatarMoeda(preview.repasseTotal)} ({preview.percentual}%)
          </span>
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

      <Button type="submit" loading={loading} className="w-full">
        <TrendingUp className="w-3.5 h-3.5" />
        Registrar contrato
      </Button>
    </form>
  )
}
