import { Badge, type BadgeVariant } from "./Badge"
import type { EtapaIndicacao, StatusContrato, StatusRepasse, StatusParcela } from "@/types"

const ETAPA_CONFIG: Record<EtapaIndicacao, { label: string; variant: BadgeVariant }> = {
  indicada:            { label: "Indicada",          variant: "muted" },
  validada:            { label: "Validada",           variant: "info" },
  reuniao_diagnostico: { label: "Reunião",            variant: "info" },
  proposta_enviada:    { label: "Proposta Enviada",   variant: "warning" },
  negociacao:          { label: "Negociação",         variant: "warning" },
  fechada:             { label: "Fechada",            variant: "success" },
  perdida:             { label: "Perdida",            variant: "danger" },
}

const CONTRATO_CONFIG: Record<StatusContrato, { label: string; variant: BadgeVariant }> = {
  ativo:      { label: "Ativo",      variant: "info" },
  concluido:  { label: "Concluído",  variant: "success" },
  cancelado:  { label: "Cancelado",  variant: "danger" },
}

const REPASSE_CONFIG: Record<StatusRepasse, { label: string; variant: BadgeVariant }> = {
  previsto:  { label: "Previsto",  variant: "muted" },
  liberado:  { label: "Liberado",  variant: "warning" },
  pago:      { label: "Pago",      variant: "success" },
  retido:    { label: "Retido",    variant: "danger" },
  ajustado:  { label: "Ajustado",  variant: "warning" },
  cancelado: { label: "Cancelado", variant: "danger" },
}

const PARCELA_CONFIG: Record<StatusParcela, { label: string; variant: BadgeVariant }> = {
  pendente:  { label: "Pendente",  variant: "muted" },
  recebida:  { label: "Recebida",  variant: "success" },
  retida:    { label: "Retida",    variant: "danger" },
  cancelada: { label: "Cancelada", variant: "danger" },
}

export function EtapaBadge({ etapa }: { etapa: EtapaIndicacao }) {
  const cfg = ETAPA_CONFIG[etapa] ?? { label: etapa, variant: "default" as BadgeVariant }
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>
}

export function ContratoBadge({ status }: { status: StatusContrato }) {
  const cfg = CONTRATO_CONFIG[status] ?? { label: status, variant: "default" as BadgeVariant }
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>
}

export function RepasseBadge({ status }: { status: StatusRepasse }) {
  const cfg = REPASSE_CONFIG[status] ?? { label: status, variant: "default" as BadgeVariant }
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>
}

export function ParcelaBadge({ status }: { status: StatusParcela }) {
  const cfg = PARCELA_CONFIG[status] ?? { label: status, variant: "default" as BadgeVariant }
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>
}
