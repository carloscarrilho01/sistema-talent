import { requireAuth } from "@/lib/auth"
import { createClient } from "@/lib/supabase/server"
import { formatarMoeda } from "@/lib/comissoes"
import Link from "next/link"
import { EtapaBadge, RepasseBadge } from "@/components/ui/StatusBadge"
import type { EtapaIndicacao, StatusRepasse } from "@/types"
import { format } from "date-fns"
import { ptBR } from "date-fns/locale"

export default async function DashboardPage() {
  const usuario = await requireAuth()
  const supabase = await createClient()
  const isAdmin = usuario.perfil === "admin"

  const inicioMes = new Date()
  inicioMes.setDate(1)
  inicioMes.setHours(0, 0, 0, 0)

  const mesAtual = format(new Date(), "MMMM 'de' yyyy", { locale: ptBR })
  const mesAtualLabel = format(new Date(), "MMMM/yyyy", { locale: ptBR })
    .replace(/^\w/, (c) => c.toUpperCase())

  // Contagens de indicações
  const { count: indicacoesMes } = await supabase
    .from("indicacoes")
    .select("*", { count: "exact", head: true })
    .gte("criado_em", inicioMes.toISOString())

  const { count: emAndamento } = await supabase
    .from("indicacoes")
    .select("*", { count: "exact", head: true })
    .not("etapa", "in", '("perdida","concluida")')

  const { count: fechadas } = await supabase
    .from("indicacoes")
    .select("*", { count: "exact", head: true })
    .in("etapa", ["fechada", "projeto_em_andamento", "concluida"])

  const { count: totalIndicacoes } = await supabase
    .from("indicacoes")
    .select("*", { count: "exact", head: true })

  const taxaConversao =
    totalIndicacoes && fechadas
      ? Math.round((fechadas / totalIndicacoes) * 100)
      : 0

  // Valor total contratado
  const { data: contratos } = await supabase
    .from("contratos")
    .select("valor_total")

  const valorContratado = contratos?.reduce((a, c) => a + (c.valor_total ?? 0), 0) ?? 0

  // Repasses
  const { data: repasses } = await supabase
    .from("repasses")
    .select(`
      id, valor, status,
      parcela:parcelas(
        tipo,
        contrato:contratos(
          cliente:clientes(razao_social),
          faixa_percentual
        )
      )
    `)
    .order("criado_em", { ascending: false })

  const repassesLiberado =
    repasses?.filter((r) => r.status === "liberado").reduce((a, r) => a + r.valor, 0) ?? 0
  const repassesPago =
    repasses?.filter((r) => r.status === "pago").reduce((a, r) => a + r.valor, 0) ?? 0

  // Últimas indicações
  const { data: ultimasIndicacoes } = await supabase
    .from("indicacoes")
    .select(`id, etapa, atualizado_em, cliente:clientes(razao_social)`)
    .order("atualizado_em", { ascending: false })
    .limit(5)

  if (isAdmin) {
    // ─── ADMIN DASHBOARD ────────────────────────────────────────
    const repassesAtivos = (repasses ?? []).filter(
      (r) => r.status === "liberado" || r.status === "previsto"
    )

    return (
      <div className="p-6 md:p-8 space-y-6">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-bold text-text-primary">Painel</h1>
            <p className="text-sm text-text-secondary mt-0.5">
              {mesAtual} · parceiro Denys
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm text-text-secondary border border-border rounded-lg px-3 py-1.5">
              {mesAtualLabel}
            </span>
            <Link
              href="/indicacoes/nova"
              className="bg-accent text-white text-sm font-medium px-4 py-2 rounded-lg hover:bg-accent-hover transition-colors"
            >
              Nova indicação
            </Link>
          </div>
        </div>

        {/* KPIs — 6 cards */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          <div className="bg-bg-white rounded-xl border border-border p-4">
            <div className="text-xs text-text-secondary mb-1">Indicações no mês</div>
            <div className="text-2xl font-bold text-text-primary">{indicacoesMes ?? 0}</div>
          </div>
          <div className="bg-bg-white rounded-xl border border-border p-4">
            <div className="text-xs text-text-secondary mb-1">Em andamento</div>
            <div className="text-2xl font-bold text-text-primary">{emAndamento ?? 0}</div>
          </div>
          <div className="bg-bg-white rounded-xl border border-border p-4">
            <div className="text-xs text-text-secondary mb-1">Fechadas · conversão</div>
            <div className="text-2xl font-bold text-text-primary">
              {fechadas ?? 0}
              <span className="text-sm font-normal text-text-muted ml-1">· {taxaConversao}%</span>
            </div>
          </div>
          <div className="bg-bg-white rounded-xl border border-border p-4">
            <div className="text-xs text-text-secondary mb-1">Valor contratado</div>
            <div className="text-xl font-bold text-text-primary">{formatarMoeda(valorContratado)}</div>
          </div>
          <div className="bg-accent rounded-xl p-4 text-white">
            <div className="text-xs text-white/70 mb-1">Liberado para pagar</div>
            <div className="text-xl font-bold">{formatarMoeda(repassesLiberado)}</div>
          </div>
          <div className="bg-bg-white rounded-xl border border-border p-4">
            <div className="text-xs text-text-secondary mb-1">Já pago ao parceiro</div>
            <div className="text-xl font-bold text-text-primary">{formatarMoeda(repassesPago)}</div>
          </div>
        </div>

        {/* Corpo em 2 colunas */}
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Repasses — col 2/3 */}
          <div className="lg:col-span-2 bg-bg-white rounded-xl border border-border">
            <div className="flex items-center justify-between px-5 py-4 border-b border-border">
              <h2 className="text-sm font-semibold text-text-primary">Repasses</h2>
              <Link
              href="/extrato"
              className="text-sm border border-border rounded-lg px-3 py-1 text-text-secondary hover:bg-bg-base transition-colors"
            >
              {repassesLiberado > 0 ? `Pagar ${formatarMoeda(repassesLiberado)}` : "Ver extrato"}
            </Link>
            </div>
            {!repassesAtivos.length ? (
              <div className="px-5 py-10 text-center text-sm text-text-muted">
                Nenhum repasse pendente.
              </div>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-xs text-text-muted border-b border-border">
                    <th className="text-left px-5 py-2.5 font-medium">Cliente</th>
                    <th className="text-left px-3 py-2.5 font-medium">Parcela</th>
                    <th className="text-left px-3 py-2.5 font-medium">Faixa</th>
                    <th className="text-right px-3 py-2.5 font-medium">Repasse</th>
                    <th className="text-left px-3 py-2.5 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {repassesAtivos.slice(0, 6).map((r) => {
                    const parcela = r.parcela as unknown as {
                      tipo: string
                      contrato: { faixa_percentual: number; cliente: { razao_social: string } | null } | null
                    } | null
                    const cliente = parcela?.contrato?.cliente?.razao_social ?? "—"
                    const faixa = parcela?.contrato?.faixa_percentual
                    const tipo = parcela?.tipo === "entrada" ? "Entrada" : "Saldo · na conclusão"
                    return (
                      <tr key={r.id} className="hover:bg-bg-base">
                        <td className="px-5 py-3 text-text-primary font-medium">{cliente}</td>
                        <td className="px-3 py-3 text-text-secondary">{tipo}</td>
                        <td className="px-3 py-3 text-text-secondary">{faixa ? `${faixa}%` : "—"}</td>
                        <td className="px-3 py-3 text-right font-medium text-text-primary">
                          {formatarMoeda(r.valor)}
                        </td>
                        <td className="px-3 py-3">
                          <RepasseBadge status={r.status as StatusRepasse} />
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            )}
            <div className="px-5 py-3 border-t border-border">
              <Link href="/extrato" className="text-sm text-accent font-medium hover:underline">
                Ver todos os repasses →
              </Link>
            </div>
          </div>

          {/* Coluna direita */}
          <div className="space-y-5">
            {/* Últimas movimentações */}
            <div className="bg-bg-white rounded-xl border border-border">
              <div className="px-5 py-4 border-b border-border">
                <h2 className="text-sm font-semibold text-text-primary">Últimas movimentações</h2>
              </div>
              <div className="divide-y divide-border">
                {!ultimasIndicacoes?.length ? (
                  <div className="px-5 py-6 text-center text-sm text-text-muted">
                    Nenhuma movimentação.
                  </div>
                ) : (
                  ultimasIndicacoes.map((ind) => {
                    const cliente = ind.cliente as unknown as { razao_social: string } | null
                    return (
                      <Link
                        key={ind.id}
                        href={`/indicacoes/${ind.id}`}
                        className="flex items-center gap-3 px-5 py-3 hover:bg-bg-base transition-colors"
                      >
                        <div className="flex-1 min-w-0">
                          <div className="text-sm text-text-primary truncate font-medium">
                            {cliente?.razao_social ?? "—"}
                          </div>
                          <EtapaBadge etapa={ind.etapa as EtapaIndicacao} />
                        </div>
                      </Link>
                    )
                  })
                )}
              </div>
              <div className="px-5 py-3 border-t border-border">
                <Link href="/indicacoes" className="text-sm text-accent font-medium hover:underline">
                  Ver indicações →
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // ─── PARCEIRO DASHBOARD (mobile-first) ──────────────────────
  const totalAReceber = repassesLiberado + (
    (repasses?.filter((r) => r.status === "previsto").reduce((a, r) => a + r.valor, 0) ?? 0)
  )
  const repassesPrevisto =
    repasses?.filter((r) => r.status === "previsto").reduce((a, r) => a + r.valor, 0) ?? 0

  return (
    <div className="max-w-sm mx-auto px-4 pt-6 pb-20 space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="text-xs text-text-muted">talent.rh · Parcerias</div>
          <h1 className="text-xl font-bold text-text-primary">
            Olá, {usuario.nome.split(" ")[0]}
          </h1>
        </div>
      </div>

      {/* Card verde principal */}
      <div className="bg-accent rounded-2xl p-5 text-white">
        <div className="text-xs text-white/70 mb-1">Você tem a receber</div>
        <div className="text-3xl font-bold mb-4">{formatarMoeda(totalAReceber)}</div>
        <div className="grid grid-cols-2 gap-2">
          <div className="bg-sidebar-active rounded-xl p-3">
            <div className="text-xs text-white/70 mb-1">Liberado</div>
            <div className="text-base font-semibold">{formatarMoeda(repassesLiberado)}</div>
            <div className="text-[11px] text-white/60 mt-0.5">cliente já pagou</div>
          </div>
          <div className="bg-sidebar-hover rounded-xl p-3">
            <div className="text-xs text-white/70 mb-1">Previsto</div>
            <div className="text-base font-semibold">{formatarMoeda(repassesPrevisto)}</div>
            <div className="text-[11px] text-white/60 mt-0.5">na conclusão dos projetos</div>
          </div>
        </div>
        <Link href="/extrato" className="mt-4 block text-sm text-white/80 hover:text-white transition-colors">
          Ver extrato →
        </Link>
      </div>

      {/* Stats rápidas */}
      <div className="grid grid-cols-3 gap-3 text-center">
        <div>
          <div className="text-2xl font-bold text-text-primary">{emAndamento ?? 0}</div>
          <div className="text-xs text-text-muted">em andamento</div>
        </div>
        <div>
          <div className="text-2xl font-bold text-text-primary">{fechadas ?? 0}</div>
          <div className="text-xs text-text-muted">fechadas</div>
        </div>
        <div>
          <div className="text-xl font-bold text-text-primary">{formatarMoeda(repassesPago)}</div>
          <div className="text-xs text-text-muted">já recebido</div>
        </div>
      </div>

      {/* Suas indicações */}
      <div>
        <h2 className="text-sm font-semibold text-text-primary mb-3">Suas indicações</h2>
        <div className="bg-bg-white rounded-xl border border-border divide-y divide-border">
          {!ultimasIndicacoes?.length ? (
            <div className="px-4 py-6 text-center text-sm text-text-muted">
              Nenhuma indicação ainda.
            </div>
          ) : (
            ultimasIndicacoes.slice(0, 4).map((ind) => {
              const cliente = ind.cliente as unknown as { razao_social: string } | null
              const repasseInd = repasses?.find(
                (r) => r.status === "liberado"
              )
              return (
                <Link
                  key={ind.id}
                  href={`/indicacoes/${ind.id}`}
                  className="flex items-center justify-between px-4 py-3 hover:bg-bg-base transition-colors"
                >
                  <div>
                    <div className="text-sm font-medium text-text-primary">
                      {cliente?.razao_social ?? "—"}
                    </div>
                    <EtapaBadge etapa={ind.etapa as EtapaIndicacao} />
                  </div>
                  {repasseInd && (
                    <span className="text-xs font-medium text-amber-text bg-amber-bg px-2 py-0.5 rounded-full whitespace-nowrap">
                      {formatarMoeda(repasseInd.valor)} liberado
                    </span>
                  )}
                </Link>
              )
            })
          )}
        </div>
      </div>

      {/* Botão indicar */}
      <Link
        href="/indicacoes/nova"
        className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-semibold text-amber-text"
        style={{ backgroundColor: "#c8a24b" }}
      >
        + Indicar empresa
      </Link>
    </div>
  )
}
