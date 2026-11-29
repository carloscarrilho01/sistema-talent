// ─── Perfis ───────────────────────────────────────────────────────────────────

export type Perfil = "admin" | "parceiro"

export interface Usuario {
  id: string
  nome: string
  email: string
  perfil: Perfil
  ativo: boolean
  criado_em: string
}

export interface Parceiro {
  id: string
  usuario_id: string
  nome: string
  cpf_cnpj: string | null
  chave_pix: string | null
  inicio_parceria: string
  criado_em: string
  usuario?: Usuario
}

// ─── Faixas de repasse ────────────────────────────────────────────────────────

export interface FaixaRepasse {
  id: string
  valor_minimo: number
  valor_maximo: number | null
  percentual: number
  vigente_desde: string
  parceiro_id: string | null
}

// ─── Clientes ─────────────────────────────────────────────────────────────────

export interface Cliente {
  id: string
  razao_social: string
  cnpj: string
  parceiro_id: string
  data_primeiro_contrato: string | null
  fim_janela: string | null
  criado_em: string
}

// ─── Indicações ───────────────────────────────────────────────────────────────

export type EtapaIndicacao =
  | "indicada"
  | "validada"
  | "reuniao_diagnostico"
  | "proposta_enviada"
  | "negociacao"
  | "fechada"
  | "perdida"

export type EtapaStatusIndicacao = "em_andamento" | "concluida"

export const ETAPAS_VENDA: EtapaIndicacao[] = [
  "indicada",
  "validada",
  "reuniao_diagnostico",
  "proposta_enviada",
  "negociacao",
  "fechada",
  "perdida",
]

export const LABEL_ETAPA: Record<EtapaIndicacao, string> = {
  indicada: "Indicada",
  validada: "Validada",
  reuniao_diagnostico: "Reunião / Diagnóstico",
  proposta_enviada: "Proposta Enviada",
  negociacao: "Negociação",
  fechada: "Fechada",
  perdida: "Perdida",
}

export interface Decisor {
  nome: string
  cargo: string | null
  telefone: string | null
  email: string | null
}

export interface Indicacao {
  id: string
  cliente_id: string
  parceiro_id: string
  decisor: Decisor
  porte: string | null
  interesse: string | null
  etapa: EtapaIndicacao
  validada_em: string | null
  recusada_em: string | null
  motivo_recusa: string | null
  motivo_perda: string | null
  etapa_projeto: "em_andamento" | "concluida" | null
  criado_em: string
  atualizado_em: string
  cliente?: Cliente
  parceiro?: Parceiro
  contrato?: Contrato
}

// ─── Eventos (linha do tempo) ─────────────────────────────────────────────────

export type TipoEvento = "mudanca_etapa" | "comentario" | "contestacao" | "validacao" | "recusa"

export interface Evento {
  id: string
  indicacao_id: string
  tipo: TipoEvento
  autor_id: string
  texto: string
  metadata: Record<string, unknown> | null
  criado_em: string
  autor?: Pick<Usuario, "id" | "nome" | "perfil">
}

// ─── Contratos ────────────────────────────────────────────────────────────────

export type StatusContrato = "ativo" | "concluido" | "cancelado"

export interface Contrato {
  id: string
  cliente_id: string
  indicacao_id: string
  servico: string
  num_vagas: number | null
  valor_total: number
  faixa_percentual: number
  repasse_total: number
  dentro_janela: boolean
  data_assinatura: string
  previsao_conclusao: string | null
  data_conclusao: string | null
  status: StatusContrato
  pdf_url: string | null
  cancelamento_data: string | null
  cancelamento_motivo: string | null
  criado_em: string
  parcelas?: Parcela[]
}

// ─── Parcelas ─────────────────────────────────────────────────────────────────

export type TipoParcela = "entrada" | "saldo"
export type StatusParcela = "pendente" | "recebida" | "retida" | "cancelada"

export interface Parcela {
  id: string
  contrato_id: string
  tipo: TipoParcela
  percentual_contrato: number
  valor: number
  vencimento: string | null
  recebido_em: string | null
  valor_recebido: number | null
  status: StatusParcela
  repasse?: Repasse
}

// ─── Repasses ─────────────────────────────────────────────────────────────────

export type StatusRepasse = "previsto" | "liberado" | "pago" | "retido" | "ajustado" | "cancelado"

export interface Repasse {
  id: string
  parcela_id: string
  parceiro_id: string
  valor: number
  status: StatusRepasse
  ajuste_valor: number | null
  ajuste_motivo: string | null
  pagamento_id: string | null
  criado_em: string
  pagamento?: PagamentoParceiro
}

// ─── Pagamentos ao parceiro ───────────────────────────────────────────────────

export interface PagamentoParceiro {
  id: string
  parceiro_id: string
  data: string
  valor_total: number
  comprovante_url: string | null
  criado_em: string
  repasses?: Repasse[]
}

// ─── Helpers de UI ────────────────────────────────────────────────────────────

export interface ResumoComissoes {
  previsto: number
  liberado: number
  pago: number
  saldo: number
}
