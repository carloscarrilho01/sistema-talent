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

  const [
    { count: indicacoesMes },
    { count: emAndamento },
    { count: fechadas },
    { count: totalIndicacoes },
    { data: contratos },
    { data: repasses },
    { data: ultimasIndicacoes },
  ] = await Promise.all([
    supabase.from("indicacoes").select("*", { count: "exact", head: true }).gte("criado_em", inicioMes.toISOString()),
    supabase.from("indicacoes").select("*", { count: "exact", head: true }).not("etapa", "in", '("perdida","concluida")'),
    supabase.from("indicacoes").select("*", { count: "exact", head: true }).in("etapa", ["fechada", "projeto_em_andamento", "concluida"]),
    supabase.from("indicacoes").select("*", { count: "exact", head: true }),
    supabase.from("contratos").select("valor_total"),
    supabase.from("repasses").select(`
      id, valor, status,
      parcela:parcelas(
        tipo,
        contrato:contratos(
          indicacao_id,
          cliente:clientes(razao_social),
          faixa_percentual
        )
      )
    `).order("criado_em", { ascending: false }),
    supabase.from("indicacoes").select(`id, etapa, atualizado_em, cliente:clientes(razao_social)`).order("atualizado_em", { ascending: false }).limit(5),
  ])

  const taxaConversao =
    totalIndicacoes && fechadas
      ? Math.round((fechadas / totalIndicacoes) * 100)
      : 0

  const valorContratado = contratos?.reduce((a, c) => a + (c.valor_total ?? 0), 0) ?? 0

  const repassesLiberado =
    repasses?.filter((r) => r.status === "liberado").reduce((a, r) => a + r.valor, 0) ?? 0
  const repassesPago =
    repasses?.filter((r) => r.status === "pago").reduce((a, r) => a + r.valor, 0) ?? 0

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

  // ─── PARCEIRO DASHBOARD (responsivo) ──────────────────────
  const repassesPrevisto =
    repasses?.filter((r) => r.status === "previsto").reduce((a, r) => a + r.valor, 0) ?? 0
  const totalAReceber = repassesLiberado + repassesPrevisto
  const totalGanho = totalAReceber + repassesPago
  const pctRecebido = totalGanho > 0 ? Math.round((repassesPago / totalGanho) * 100) : 0

  // Agrupa repasses por indicação — corrige o bug de repetir o mesmo valor em todas
  const repassePorIndicacao = new Map<string, { total: number; liberado: number; previsto: number; pago: number }>()
  for (const r of repasses ?? []) {
    const parcela = r.parcela as unknown as {
      contrato: { indicacao_id: string | null } | null
    } | null
    const indId = parcela?.contrato?.indicacao_id
    if (!indId) continue
    const g = repassePorIndicacao.get(indId) ?? { total: 0, liberado: 0, previsto: 0, pago: 0 }
    g.total += r.valor
    if (r.status === "liberado") g.liberado += r.valor
    else if (r.status === "previsto") g.previsto += r.valor
    else if (r.status === "pago") g.pago += r.valor
    repassePorIndicacao.set(indId, g)
  }

  return (
    <div className="p-4 md:p-8 max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <div className="text-xs text-text-muted">talent.rh · Parcerias</div>
        <h1 className="text-2xl font-bold text-text-primary">
          Olá, {usuario.nome.split(" ")[0]}
        </h1>
        <p className="text-sm text-text-secondary mt-0.5">
          Aqui está o resumo das suas parcerias e comissões.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-3 items-start">
        {/* Coluna principal */}
        <div className="lg:col-span-2 space-y-5">
          {/* Card verde principal */}
          <div className="bg-accent rounded-2xl p-5 md:p-6 text-white">
            <div className="text-xs text-white/70 mb-1">Você tem a receber</div>
            <div className="text-3xl md:text-4xl font-bold mb-4">{formatarMoeda(totalAReceber)}</div>
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-sidebar-active rounded-xl p-3">
                <div className="text-xs text-white/70 mb-1">Liberado</div>
                <div className="text-lg font-semibold">{formatarMoeda(repassesLiberado)}</div>
                <div className="text-[11px] text-white/60 mt-0.5">cliente já pagou · pronto pra receber</div>
              </div>
              <div className="bg-sidebar-hover rounded-xl p-3">
                <div className="text-xs text-white/70 mb-1">Previsto</div>
                <div className="text-lg font-semibold">{formatarMoeda(repassesPrevisto)}</div>
                <div className="text-[11px] text-white/60 mt-0.5">na conclusão dos projetos</div>
              </div>
            </div>
            {/* Progresso de recebimento */}
            <div className="mt-4">
              <div className="flex items-center justify-between text-[11px] text-white/70 mb-1.5">
                <span>Já recebido: {formatarMoeda(repassesPago)}</span>
                <span>{pctRecebido}% do total</span>
              </div>
              <div className="h-1.5 rounded-full bg-white/20 overflow-hidden">
                <div className="h-full bg-white/80 rounded-full" style={{ width: `${pctRecebido}%` }} />
              </div>
            </div>
            <Link href="/extrato" className="mt-4 inline-block text-sm text-white/80 hover:text-white transition-colors">
              Ver extrato completo →
            </Link>
          </div>

          {/* Stats rápidas */}
          <div className="grid grid-cols-3 gap-3">
            {[
              { valor: String(totalIndicacoes ?? 0), label: "indicações", sub: "no total" },
              { valor: String(fechadas ?? 0), label: "fechadas", sub: `${taxaConversao}% conversão` },
              { valor: formatarMoeda(repassesPago), label: "já recebido", sub: "pago a você" },
            ].map((s, i) => (
              <div key={i} className="bg-bg-white rounded-xl border border-border p-4 text-center">
                <div className="text-xl md:text-2xl font-bold text-text-primary">{s.valor}</div>
                <div className="text-xs text-text-muted mt-0.5">{s.label}</div>
                <div className="text-[11px] text-text-muted/70">{s.sub}</div>
              </div>
            ))}
          </div>

          {/* Suas indicações */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold text-text-primary">Suas indicações</h2>
              <Link href="/indicacoes" className="text-xs text-accent font-medium hover:underline">
                Ver todas →
              </Link>
            </div>
            <div className="bg-bg-white rounded-xl border border-border divide-y divide-border">
              {!ultimasIndicacoes?.length ? (
                <div className="px-4 py-8 text-center text-sm text-text-muted">
                  Você ainda não fez nenhuma indicação.
                </div>
              ) : (
                ultimasIndicacoes.map((ind) => {
                  const cliente = ind.cliente as unknown as { razao_social: string } | null
                  const rep = repassePorIndicacao.get(ind.id)
                  return (
                    <Link
                      key={ind.id}
                      href={`/indicacoes/${ind.id}`}
                      className="flex items-center justify-between gap-3 px-4 py-3.5 hover:bg-bg-base transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-text-primary truncate">
                          {cliente?.razao_social ?? "—"}
                        </div>
                        <div className="mt-1">
                          <EtapaBadge etapa={ind.etapa as EtapaIndicacao} />
                        </div>
                      </div>
                      {rep && rep.total > 0 && (
                        <div className="text-right flex-shrink-0">
                          <div className="text-sm font-semibold text-text-primary">
                            {formatarMoeda(rep.total)}
                          </div>
                          <div className="text-[11px] mt-0.5 space-x-1">
                            {rep.pago > 0 && (
                              <span className="text-success">{formatarMoeda(rep.pago)} recebido</span>
                            )}
                            {rep.liberado > 0 && (
                              <span className="text-warning">{formatarMoeda(rep.liberado)} liberado</span>
                            )}
                            {rep.previsto > 0 && (
                              <span className="text-text-muted">{formatarMoeda(rep.previsto)} previsto</span>
                            )}
                          </div>
                        </div>
                      )}
                    </Link>
                  )
                })
              )}
            </div>
          </div>
        </div>

        {/* Coluna lateral */}
        <div className="space-y-5">
          {/* Próximo recebimento */}
          <div className="bg-bg-white rounded-xl border border-border p-5">
            <h2 className="text-sm font-semibold text-text-primary mb-3">Próximo recebimento</h2>
            {repassesLiberado > 0 ? (
              <div className="space-y-1">
                <div className="text-2xl font-bold text-warning">{formatarMoeda(repassesLiberado)}</div>
                <p className="text-xs text-text-secondary">
                  Pronto para ser pago — a talent.rh já pode te repassar esse valor.
                </p>
              </div>
            ) : repassesPrevisto > 0 ? (
              <div className="space-y-1">
                <div className="text-2xl font-bold text-text-primary">{formatarMoeda(repassesPrevisto)}</div>
                <p className="text-xs text-text-secondary">
                  A caminho quando os projetos em andamento forem concluídos.
                </p>
              </div>
            ) : (
              <p className="text-xs text-text-muted">
                Nenhum recebimento pendente. Indique uma empresa para começar a ganhar comissões.
              </p>
            )}
          </div>

          {/* Como funciona */}
          <div className="bg-bg-base rounded-xl border border-border p-5">
            <h2 className="text-sm font-semibold text-text-primary mb-2">Como funciona</h2>
            <ol className="text-xs text-text-secondary space-y-1.5 list-decimal list-inside">
              <li>Você indica uma empresa.</li>
              <li>A talent.rh fecha o contrato.</li>
              <li>Quando o cliente paga, sua comissão é <span className="text-warning font-medium">liberada</span>.</li>
              <li>A talent.rh te repassa o valor.</li>
            </ol>
          </div>

          {/* Botão indicar */}
          <Link
            href="/indicacoes/nova"
            className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl text-sm font-semibold shadow-sm hover:opacity-95 transition-opacity"
            style={{ backgroundColor: "#c8a24b", color: "#3b2f12" }}
          >
            + Indicar empresa
          </Link>
        </div>
      </div>
    </div>
  )
}
