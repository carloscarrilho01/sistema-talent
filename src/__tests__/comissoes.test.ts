import { describe, it, expect } from "vitest"
import {
  calcularFaixa,
  dentroJanela,
  calcularFimJanela,
  janelaPróximaDeVencer,
  FAIXAS_PADRAO,
  reaisParaCentavos,
} from "@/lib/comissoes"

const f = FAIXAS_PADRAO

describe("calcularFaixa", () => {
  it("15% para contratos até R$ 5.000", () => {
    const r = calcularFaixa(reaisParaCentavos(5000), f)
    expect(r.percentual).toBe(15)
    expect(r.repasseTotal).toBe(reaisParaCentavos(750))
  })

  it("15% para contratos entre R$ 5.001 e R$ 10.000", () => {
    const r = calcularFaixa(reaisParaCentavos(10000), f)
    expect(r.percentual).toBe(15)
    expect(r.repasseTotal).toBe(reaisParaCentavos(1500))
  })

  it("20% para contratos entre R$ 10.001 e R$ 20.000", () => {
    const r = calcularFaixa(reaisParaCentavos(20000), f)
    expect(r.percentual).toBe(20)
    expect(r.repasseTotal).toBe(reaisParaCentavos(4000))
  })

  it("25% para contratos entre R$ 20.001 e R$ 40.000", () => {
    const r = calcularFaixa(reaisParaCentavos(30000), f)
    expect(r.percentual).toBe(25)
    expect(r.repasseTotal).toBe(reaisParaCentavos(7500))
  })

  it("30% para contratos acima de R$ 40.000", () => {
    const r = calcularFaixa(reaisParaCentavos(50000), f)
    expect(r.percentual).toBe(30)
    expect(r.repasseTotal).toBe(reaisParaCentavos(15000))
  })

  it("repasse dividido em duas parcelas iguais (entrada + saldo)", () => {
    const r = calcularFaixa(reaisParaCentavos(20000), f)
    expect(r.parcelaEntrada + r.parcelaSaldo).toBe(r.repasseTotal)
  })

  it("valor exato na borda: R$ 10.000,00 = 15%", () => {
    const r = calcularFaixa(reaisParaCentavos(10000), f)
    expect(r.percentual).toBe(15)
  })

  it("valor logo acima da borda: R$ 10.000,01 = 20%", () => {
    const r = calcularFaixa(10000_01, f)
    expect(r.percentual).toBe(20)
  })

  it("valor exato na borda: R$ 5.000,00 = 15%", () => {
    const r = calcularFaixa(reaisParaCentavos(5000), f)
    expect(r.percentual).toBe(15)
  })

  it("valor logo acima: R$ 5.000,01 ainda é 15%", () => {
    const r = calcularFaixa(500001, f)
    expect(r.percentual).toBe(15)
  })

  it("lança erro se valor <= 0", () => {
    expect(() => calcularFaixa(0, f)).toThrow()
    expect(() => calcularFaixa(-100, f)).toThrow()
  })

  it("exemplo do PRD: R$ 25.000 → 25% → R$ 6.250", () => {
    const r = calcularFaixa(reaisParaCentavos(25000), f)
    expect(r.percentual).toBe(25)
    expect(r.repasseTotal).toBe(reaisParaCentavos(6250))
  })
})

describe("dentroJanela", () => {
  it("retorna true se novo contrato é no mesmo dia", () => {
    const hoje = new Date("2025-01-15")
    expect(dentroJanela(hoje, hoje)).toBe(true)
  })

  it("retorna true se novo contrato é 11 meses depois", () => {
    const inicio = new Date("2025-01-15")
    const onzeMeses = new Date("2025-12-15")
    expect(dentroJanela(inicio, onzeMeses)).toBe(true)
  })

  it("retorna true no último dia da janela", () => {
    const inicio = new Date("2025-01-15")
    const fimJanela = new Date("2026-01-15")
    expect(dentroJanela(inicio, fimJanela)).toBe(true)
  })

  it("retorna false um dia depois do fim da janela", () => {
    const inicio = new Date("2025-01-15")
    const depois = new Date("2026-01-16")
    expect(dentroJanela(inicio, depois)).toBe(false)
  })
})

describe("calcularFimJanela", () => {
  it("retorna 1 ano após a data de assinatura", () => {
    const inicio = new Date(2025, 2, 10) // mês 0-indexado, sem problema de timezone
    const fim = calcularFimJanela(inicio)
    expect(fim.getFullYear()).toBe(2026)
    expect(fim.getMonth()).toBe(2)
    expect(fim.getDate()).toBe(10)
  })
})

describe("janelaPróximaDeVencer", () => {
  it("retorna true se vence em 15 dias (< 30 dias)", () => {
    const em15Dias = new Date()
    em15Dias.setDate(em15Dias.getDate() + 15)
    expect(janelaPróximaDeVencer(em15Dias)).toBe(true)
  })

  it("retorna false se vence em 60 dias (> 30 dias)", () => {
    const em60Dias = new Date()
    em60Dias.setDate(em60Dias.getDate() + 60)
    expect(janelaPróximaDeVencer(em60Dias)).toBe(false)
  })

  it("retorna false se já venceu", () => {
    const ontem = new Date()
    ontem.setDate(ontem.getDate() - 1)
    expect(janelaPróximaDeVencer(ontem)).toBe(false)
  })
})
