import { requireAuth } from "@/lib/auth"
import { createClient } from "@/lib/supabase/server"
import { formatarMoeda } from "@/lib/comissoes"
import { ExtratoClient } from "@/components/repasses/ExtratoClient"
import { format } from "date-fns"
import { ptBR } from "date-fns/locale"

export default async function ExtratoPage() {
  const usuario = await requireAuth()
  const supabase = await createClient()

  const { data: repasses } = await supabase
    .from("repasses")
    .select(`
      id, valor, status, ajuste_motivo,
      parcela:parcelas(tipo, recebido_em, valor_recebido,
        contrato:contratos(id, servico, valor_total, faixa_percentual, data_assinatura,
          cliente:clientes(razao_social)
        )
      ),
      pagamento:pagamentos_parceiro(id, data, valor_total, comprovante_path)
    `)
    .order("criado_em", { ascending: false })

  // Totais globais
  const totalPrevisto = repasses?.filter((r) => r.status === "previsto").reduce((a, r) => a + r.valor, 0) ?? 0
  const totalLiberado = repasses?.filter((r) => r.status === "liberado").reduce((a, r) => a + r.valor, 0) ?? 0
  const totalPago = repasses?.filter((r) => r.status === "pago").reduce((a, r) => a + r.valor, 0) ?? 0

  // Normaliza e agrupa por mês de assinatura do contrato
  type RepasseNorm = {
    id: string
    valor: number
    status: "previsto" | "liberado" | "pago" | "retido" | "ajustado" | "cancelado"
    ajuste_motivo: string | null
    parcela: { tipo: "entrada" | "saldo"; recebido_em: string | null; valor_recebido: number | null }
    contrato: {
      id: string; servico: string; valor_total: number
      faixa_percentual: number; data_assinatura: string; cliente_nome: string
    }
    pagamento: { id: string; data: string; valor_total: number; comprovante_url: string | null } | null
  }

  const normalizados: RepasseNorm[] = (repasses ?? []).flatMap((r) => {
    const parcela = r.parcela as unknown as { tipo: string; recebido_em: string | null; valor_recebido: number | null; contrato: { id: string; servico: string; valor_total: number; faixa_percentual: number; data_assinatura: string; cliente: { razao_social: string } | null } | null } | null
    if (!parcela?.contrato) return []
    const pg = (Array.isArray(r.pagamento) ? r.pagamento[0] : r.pagamento) as { id: string; data: string; valor_total: number; comprovante_path: string | null } | null
    return [{
      id: r.id,
      valor: r.valor,
      status: r.status as RepasseNorm["status"],
      ajuste_motivo: r.ajuste_motivo,
      parcela: { tipo: parcela.tipo as "entrada" | "saldo", recebido_em: parcela.recebido_em, valor_recebido: parcela.valor_recebido },
      contrato: {
        id: parcela.contrato.id,
        servico: parcela.contrato.servico,
        valor_total: parcela.contrato.valor_total,
        faixa_percentual: parcela.contrato.faixa_percentual,
        data_assinatura: parcela.contrato.data_assinatura,
        cliente_nome: parcela.contrato.cliente?.razao_social ?? "—",
      },
      pagamento: pg ? { id: pg.id, data: pg.data, valor_total: pg.valor_total, comprovante_url: pg.comprovante_path } : null,
    }]
  })

  // Agrupa por mês
  const grupoMap = new Map<string, {
    mes: string; label: string
    repasses: RepasseNorm[]
    totalPrevisto: number; totalLiberado: number; totalPago: number
  }>()

  for (const r of normalizados) {
    const data = new Date(r.contrato.data_assinatura)
    const mesKey = `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, "0")}`
    const mesLabel = format(data, "MMMM yyyy", { locale: ptBR })
      .replace(/^\w/, (c) => c.toUpperCase())

    if (!grupoMap.has(mesKey)) {
      grupoMap.set(mesKey, { mes: mesKey, label: mesLabel, repasses: [], totalPrevisto: 0, totalLiberado: 0, totalPago: 0 })
    }
    const g = grupoMap.get(mesKey)!
    g.repasses.push(r)
    if (r.status === "previsto") g.totalPrevisto += r.valor
    if (r.status === "liberado") g.totalLiberado += r.valor
    if (r.status === "pago") g.totalPago += r.valor
  }

  const grupos = Array.from(grupoMap.values()).sort((a, b) => b.mes.localeCompare(a.mes))

  const isParceiro = usuario.perfil === "parceiro"

  return (
    <div className="p-4 md:p-8 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-xl font-semibold text-text-primary">Extrato de comissões</h1>
        <p className="text-sm text-text-secondary mt-0.5">
          Histórico de repasses por contrato fechado
        </p>
      </div>

      {/* Resumo */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: "Previsto", valor: totalPrevisto, cor: "text-text-muted" },
          { label: "Liberado", valor: totalLiberado, cor: "text-warning" },
          { label: "Pago", valor: totalPago, cor: "text-success" },
        ].map((item) => (
          <div key={item.label} className="bg-bg-white rounded-2xl border border-border shadow-card p-4 text-center">
            <div className="text-xs text-text-muted mb-1">{item.label}</div>
            <div className={`text-lg font-semibold ${item.cor}`}>{formatarMoeda(item.valor)}</div>
          </div>
        ))}
      </div>

      <ExtratoClient grupos={grupos} isParceiro={isParceiro} isAdmin={usuario.perfil === "admin"} />
    </div>
  )
}
