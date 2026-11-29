import { requireAuth } from "@/lib/auth"
import { createClient } from "@/lib/supabase/server"
import Link from "next/link"
import { Plus } from "lucide-react"
import { EtapaBadge } from "@/components/ui/StatusBadge"
import { formatarCNPJ } from "@/lib/validacoes"
import { formatDistanceToNow } from "date-fns"
import { ptBR } from "date-fns/locale"
import { AvançarEtapaBtn } from "@/components/indicacoes/AvançarEtapaBtn"
import type { EtapaIndicacao } from "@/types"

const ETAPAS_FILTRO: { label: string; value: EtapaIndicacao | "todas" }[] = [
  { label: "Todas",          value: "todas" },
  { label: "Indicada",       value: "indicada" },
  { label: "Validada",       value: "validada" },
  { label: "Reunião",        value: "reuniao_diagnostico" },
  { label: "Proposta",       value: "proposta_enviada" },
  { label: "Negociação",     value: "negociacao" },
  { label: "Fechada",        value: "fechada" },
  { label: "Perdida",        value: "perdida" },
]

interface PageProps {
  searchParams: Promise<{ etapa?: string }>
}

export default async function IndicacoesPage({ searchParams }: PageProps) {
  const usuario = await requireAuth()
  const supabase = await createClient()
  const { etapa: etapaFiltro } = await searchParams

  let query = supabase
    .from("indicacoes")
    .select(`
      id, etapa, etapa_projeto, criado_em, atualizado_em,
      cliente:clientes(razao_social, cnpj),
      contrato:contratos(valor_total, status)
    `)
    .order("atualizado_em", { ascending: false })

  if (etapaFiltro && etapaFiltro !== "todas") {
    query = query.eq("etapa", etapaFiltro)
  }

  const { data: indicacoes } = await query

  return (
    <div className="p-4 md:p-8 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-text-primary">Indicações</h1>
          <p className="text-sm text-text-secondary mt-0.5">
            {indicacoes?.length ?? 0} {indicacoes?.length === 1 ? "empresa" : "empresas"}
          </p>
        </div>
        <Link
          href="/indicacoes/nova"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-accent text-white text-sm font-medium hover:bg-accent-hover transition-colors"
        >
          <Plus className="w-4 h-4" />
          Nova indicação
        </Link>
      </div>

      {/* Filtros */}
      <div className="flex gap-2 overflow-x-auto pb-1 -mx-4 px-4 md:mx-0 md:px-0">
        {ETAPAS_FILTRO.map((f) => (
          <Link
            key={f.value}
            href={f.value === "todas" ? "/indicacoes" : `/indicacoes?etapa=${f.value}`}
            className={`flex-shrink-0 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
              (etapaFiltro ?? "todas") === f.value
                ? "bg-accent text-white border-transparent"
                : "border-border text-text-secondary hover:border-border-strong"
            }`}
          >
            {f.label}
          </Link>
        ))}
      </div>

      {/* Lista */}
      {!indicacoes?.length ? (
        <div className="bg-bg-white rounded-2xl border border-border p-12 text-center">
          <p className="text-text-secondary text-sm">Nenhuma indicação encontrada.</p>
          <Link href="/indicacoes/nova" className="mt-3 inline-block text-sm text-info font-medium">
            Cadastrar a primeira indicação →
          </Link>
        </div>
      ) : (
        <div className="bg-bg-white rounded-2xl border border-border divide-y divide-border">
          {indicacoes.map((ind) => {
            const cliente = ind.cliente as unknown as { razao_social: string; cnpj: string } | null
            const contrato = ind.contrato as unknown as { valor_total: number; status: string } | null
            const diasNaEtapa = formatDistanceToNow(new Date(ind.atualizado_em), {
              locale: ptBR,
              addSuffix: false,
            })

            return (
              <Link
                key={ind.id}
                href={`/indicacoes/${ind.id}`}
                className="flex items-center gap-4 px-5 py-4 hover:bg-bg-surface transition-colors first:rounded-t-2xl last:rounded-b-2xl"
              >
                {/* Inicial empresa */}
                <div className="w-9 h-9 rounded-xl bg-bg-base border border-border flex items-center justify-center text-sm font-semibold text-text-secondary flex-shrink-0">
                  {cliente?.razao_social?.[0]?.toUpperCase() ?? "?"}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-medium text-text-primary truncate">
                      {cliente?.razao_social ?? "—"}
                    </span>
                    <EtapaBadge etapa={ind.etapa as EtapaIndicacao} />
                    {ind.etapa_projeto === "em_andamento" && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-info-bg text-info font-medium">
                        Em andamento
                      </span>
                    )}
                    {ind.etapa_projeto === "concluida" && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-success-bg text-success font-medium">
                        Concluído
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-text-muted mt-0.5">
                    {cliente?.cnpj ? `CNPJ ${formatarCNPJ(cliente.cnpj)} · ` : ""}{diasNaEtapa} nesta etapa
                  </div>
                </div>

                {contrato && (
                  <div className="text-right flex-shrink-0">
                    <div className="text-sm font-medium text-text-primary">
                      {new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(
                        contrato.valor_total / 100
                      )}
                    </div>
                    <div className="text-xs text-text-muted">contrato</div>
                  </div>
                )}

                {/* Botão avançar etapa — apenas admin */}
                {usuario.perfil === "admin" && (
                  <AvançarEtapaBtn
                    indicacaoId={ind.id}
                    etapaAtual={ind.etapa as EtapaIndicacao}
                  />
                )}
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
