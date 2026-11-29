import type { FaixaRepasse } from "@/types"

export interface ResultadoComissao {
  faixa: FaixaRepasse
  percentual: number
  repasseTotal: number
  parcelaEntrada: number
  parcelaSaldo: number
}

// Faixas padrão do contrato de parceria (valor em centavos)
export const FAIXAS_PADRAO: Omit<FaixaRepasse, "id" | "vigente_desde" | "parceiro_id">[] = [
  { valor_minimo: 0,       valor_maximo: 500000,  percentual: 15 },
  { valor_minimo: 500001,  valor_maximo: 1000000, percentual: 15 },
  { valor_minimo: 1000001, valor_maximo: 2000000, percentual: 20 },
  { valor_minimo: 2000001, valor_maximo: 4000000, percentual: 25 },
  { valor_minimo: 4000001, valor_maximo: null,     percentual: 30 },
]

/**
 * Calcula a comissão para um contrato.
 * O percentual é aplicado sobre o valor total (não progressivo).
 * Os limites são "até e inclusive" para evitar ambiguidade em centavos.
 *
 * @param valorContrato Valor total do contrato em centavos
 * @param faixas Array de faixas de repasse configuradas
 */
export function calcularFaixa(
  valorContrato: number,
  faixas: Omit<FaixaRepasse, "id" | "vigente_desde" | "parceiro_id">[]
): ResultadoComissao {
  if (valorContrato <= 0) {
    throw new Error("Valor do contrato deve ser maior que zero")
  }

  const faixasOrdenadas = [...faixas].sort((a, b) => a.valor_minimo - b.valor_minimo)

  const faixa = faixasOrdenadas.find(
    (f) =>
      valorContrato >= f.valor_minimo &&
      (f.valor_maximo === null || valorContrato <= f.valor_maximo)
  )

  if (!faixa) {
    throw new Error(`Nenhuma faixa encontrada para o valor ${valorContrato}`)
  }

  const repasseTotal = Math.round((valorContrato * faixa.percentual) / 100)
  const parcelaEntrada = Math.round(repasseTotal / 2)
  const parcelaSaldo = repasseTotal - parcelaEntrada

  return {
    faixa: faixa as FaixaRepasse,
    percentual: faixa.percentual,
    repasseTotal,
    parcelaEntrada,
    parcelaSaldo,
  }
}

/**
 * Verifica se um novo contrato está dentro da janela de 12 meses.
 * A janela começa na assinatura do primeiro contrato com aquele cliente.
 *
 * @param dataAssinaturaPrimeiro Data de assinatura do primeiro contrato
 * @param dataNovoContrato Data do novo contrato (default: hoje)
 */
export function dentroJanela(
  dataAssinaturaPrimeiro: Date,
  dataNovoContrato: Date = new Date()
): boolean {
  const fimJanela = new Date(dataAssinaturaPrimeiro)
  fimJanela.setFullYear(fimJanela.getFullYear() + 1)
  return dataNovoContrato <= fimJanela
}

/**
 * Calcula a data de fim da janela (assinatura + 12 meses).
 */
export function calcularFimJanela(dataAssinatura: Date): Date {
  const fim = new Date(dataAssinatura)
  fim.setFullYear(fim.getFullYear() + 1)
  return fim
}

/**
 * Verifica se a janela vence em até X dias a partir de hoje.
 */
export function janelaPróximaDeVencer(fimJanela: Date, diasAviso = 30): boolean {
  const hoje = new Date()
  const limite = new Date(hoje)
  limite.setDate(limite.getDate() + diasAviso)
  return fimJanela > hoje && fimJanela <= limite
}

// ─── Formatação ───────────────────────────────────────────────────────────────

export function formatarMoeda(centavos: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(centavos / 100)
}

export function centavosParaReais(centavos: number): number {
  return centavos / 100
}

export function reaisParaCentavos(reais: number): number {
  return Math.round(reais * 100)
}
