"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { Input } from "@/components/ui/Input"
import { Button } from "@/components/ui/Button"
import { novaIndicacaoSchema, type NovaIndicacaoInput, formatarCNPJ, limparCNPJ } from "@/lib/validacoes"
import { ArrowLeft, AlertCircle, CheckCircle } from "lucide-react"
import Link from "next/link"

export default function NovaIndicacaoPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [cnpjStatus, setCnpjStatus] = useState<"idle" | "checking" | "ok" | "duplicado">("idle")
  const [cnpjExistente, setCnpjExistente] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
    setValue,
  } = useForm<NovaIndicacaoInput>({
    resolver: zodResolver(novaIndicacaoSchema),
  })

  const cnpjValue = watch("cnpj")

  async function verificarCNPJ(cnpj: string) {
    const limpo = limparCNPJ(cnpj)
    if (limpo.length !== 14) return
    setCnpjStatus("checking")
    try {
      const res = await fetch(`/api/indicacoes/cnpj?cnpj=${limpo}`)
      const data = await res.json()
      if (data.disponivel) {
        setCnpjStatus("ok")
        setCnpjExistente(null)
      } else {
        setCnpjStatus("duplicado")
        setCnpjExistente(data.cliente?.razao_social ?? null)
      }
    } catch {
      setCnpjStatus("idle")
    }
  }

  async function onSubmit(data: NovaIndicacaoInput) {
    if (cnpjStatus === "duplicado") return
    setErro(null)
    setLoading(true)
    try {
      const res = await fetch("/api/indicacoes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      })
      const result = await res.json()
      if (!res.ok) throw new Error(result.error ?? "Erro ao cadastrar indicação")
      router.push(`/indicacoes/${result.id}`)
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Erro desconhecido")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="p-4 md:p-8 max-w-xl">
      <div className="mb-6">
        <Link href="/indicacoes" className="inline-flex items-center gap-1.5 text-sm text-text-secondary hover:text-text-primary mb-4">
          <ArrowLeft className="w-4 h-4" />
          Voltar
        </Link>
        <h1 className="text-xl font-semibold text-text-primary">Nova indicação</h1>
        <p className="text-sm text-text-secondary mt-1">Preencha os dados da empresa que você está indicando.</p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Empresa */}
        <div className="bg-bg-white rounded-2xl border border-border p-5 space-y-4">
          <h2 className="text-sm font-semibold text-text-primary">Empresa</h2>

          <Input
            label="Razão social *"
            placeholder="Nome da empresa"
            error={errors.razao_social?.message}
            {...register("razao_social")}
          />

          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-text-primary">CNPJ</label>
            <div className="relative">
              <input
                placeholder="00.000.000/0000-00 (opcional)"
                className={`w-full px-3 py-2 rounded-lg border bg-bg-white text-text-primary placeholder:text-text-muted text-sm focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent pr-9 ${
                  cnpjStatus === "duplicado" ? "border-danger" : errors.cnpj ? "border-danger" : "border-border"
                }`}
                {...register("cnpj", {
                  onChange: (e) => {
                    const formatted = formatarCNPJ(e.target.value)
                    setValue("cnpj", formatted)
                    if (limparCNPJ(formatted).length === 14) {
                      verificarCNPJ(formatted)
                    } else {
                      setCnpjStatus("idle")
                    }
                  },
                })}
              />
              {cnpjStatus === "ok" && (
                <CheckCircle className="absolute right-3 top-2.5 w-4 h-4 text-success" />
              )}
              {cnpjStatus === "duplicado" && (
                <AlertCircle className="absolute right-3 top-2.5 w-4 h-4 text-danger" />
              )}
            </div>
            {errors.cnpj && <p className="text-xs text-danger">{errors.cnpj.message}</p>}
            {cnpjStatus === "duplicado" && (
              <p className="text-xs text-danger">
                CNPJ já cadastrado{cnpjExistente ? ` como "${cnpjExistente}"` : ""}.
              </p>
            )}
          </div>
        </div>

        {/* Decisor */}
        <div className="bg-bg-white rounded-2xl border border-border p-5 space-y-4">
          <h2 className="text-sm font-semibold text-text-primary">Decisor apresentado</h2>

          <Input
            label="Nome *"
            placeholder="Nome completo"
            error={errors.decisor_nome?.message}
            {...register("decisor_nome")}
          />

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Cargo"
              placeholder="Ex: CEO, RH"
              {...register("decisor_cargo")}
            />
            <Input
              label="Telefone"
              placeholder="(11) 99999-9999"
              type="tel"
              {...register("decisor_telefone")}
            />
          </div>

          <Input
            label="E-mail"
            placeholder="email@empresa.com"
            type="email"
            error={errors.decisor_email?.message}
            {...register("decisor_email")}
          />
        </div>

        {/* Contexto */}
        <div className="bg-bg-white rounded-2xl border border-border p-5 space-y-4">
          <h2 className="text-sm font-semibold text-text-primary">Contexto</h2>

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Nº de funcionários"
              placeholder="Ex: 50-200"
              {...register("porte")}
            />
            <Input
              label="Interesse"
              placeholder="Ex: 3 vagas de TI"
              {...register("interesse")}
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-text-primary">Observações</label>
            <textarea
              rows={3}
              placeholder="Contexto adicional sobre a empresa ou contato..."
              className="w-full px-3 py-2 rounded-lg border border-border bg-bg-white text-text-primary placeholder:text-text-muted text-sm focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent resize-none"
              {...register("observacoes")}
            />
          </div>
        </div>

        {erro && (
          <div className="flex items-start gap-2 p-3 rounded-lg bg-danger-bg text-danger text-sm">
            <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <span>
              {erro}
              {erro.includes("parceiro") && (
                <Link href="/configuracoes" className="ml-1 underline font-medium">
                  Cadastrar em Configurações →
                </Link>
              )}
            </span>
          </div>
        )}

        <div className="flex gap-3">
          <Link href="/indicacoes" className="flex-1">
            <Button type="button" variant="secondary" className="w-full">
              Cancelar
            </Button>
          </Link>
          <Button
            type="submit"
            loading={loading}
            disabled={cnpjStatus === "duplicado" || cnpjStatus === "checking" || loading}
            className="flex-1"
          >
            Cadastrar indicação
          </Button>
        </div>
      </form>
    </div>
  )
}
