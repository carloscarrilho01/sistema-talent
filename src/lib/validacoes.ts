import { z } from "zod"

// ─── CNPJ ─────────────────────────────────────────────────────────────────────

function validarCNPJ(cnpj: string): boolean {
  const limpo = cnpj.replace(/\D/g, "")
  if (limpo.length !== 14) return false
  if (/^(\d)\1+$/.test(limpo)) return false

  const calc = (len: number) => {
    let soma = 0
    let pos = len - 7
    for (let i = len; i >= 1; i--) {
      soma += parseInt(limpo.charAt(len - i)) * pos--
      if (pos < 2) pos = 9
    }
    return soma % 11 < 2 ? 0 : 11 - (soma % 11)
  }

  return calc(12) === parseInt(limpo.charAt(12)) && calc(13) === parseInt(limpo.charAt(13))
}

export const cnpjSchema = z.string().refine((v) => validarCNPJ(v), "CNPJ inválido")

export function formatarCNPJ(cnpj: string): string {
  const n = cnpj.replace(/\D/g, "")
  return n.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, "$1.$2.$3/$4-$5")
}

export function limparCNPJ(cnpj: string): string {
  return cnpj.replace(/\D/g, "")
}

// ─── Schemas de formulários ───────────────────────────────────────────────────

export const novaIndicacaoSchema = z.object({
  razao_social:    z.string().min(2, "Razão social obrigatória"),
  cnpj:            z.string().refine((v) => !v || validarCNPJ(v), "CNPJ inválido").optional().or(z.literal("")),
  decisor_nome:    z.string().min(2, "Nome do decisor obrigatório"),
  decisor_cargo:   z.string().optional(),
  decisor_telefone: z.string().optional(),
  decisor_email:   z.string().email("E-mail inválido").optional().or(z.literal("")),
  porte:           z.string().optional(),
  interesse:       z.string().optional(),
  observacoes:     z.string().optional(),
})

export type NovaIndicacaoInput = z.infer<typeof novaIndicacaoSchema>

export const fecharIndicacaoSchema = z.object({
  servico:            z.string().min(1, "Serviço obrigatório"),
  num_vagas:          z.number().int().positive().optional(),
  valor_total_reais:  z.number().positive("Valor deve ser maior que zero"),
  data_assinatura:    z.string().min(1, "Data de assinatura obrigatória"),
  previsao_conclusao: z.string().optional(),
})

export type FecharIndicacaoInput = z.infer<typeof fecharIndicacaoSchema>

export const comentarioSchema = z.object({
  texto: z.string().min(1, "Comentário não pode ser vazio").max(1000),
})

export type ComentarioInput = z.infer<typeof comentarioSchema>
