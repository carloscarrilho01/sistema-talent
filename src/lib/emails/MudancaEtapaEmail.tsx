import { Text, Hr } from "@react-email/components"
import React from "react"
import { BaseEmail, EmailRow, ActionButton, palette } from "./base"

const ETAPA_LABEL: Record<string, string> = {
  indicada: "Indicada",
  validada: "Validada",
  reuniao_diagnostico: "Reunião / Diagnóstico",
  proposta_enviada: "Proposta Enviada",
  negociacao: "Negociação",
  fechada: "Contrato Fechado",
  perdida: "Perdida",
}

interface Props {
  parceiroNome: string
  clienteRazaoSocial: string
  etapaAnterior: string
  etapaNova: string
  motivo?: string | null
  appUrl: string
  indicacaoId: string
}

export default function MudancaEtapaEmail({
  parceiroNome,
  clienteRazaoSocial,
  etapaAnterior,
  etapaNova,
  motivo,
  appUrl,
  indicacaoId,
}: Props) {
  const isPositiva = etapaNova === "fechada"
  const isNegativa = etapaNova === "perdida"

  return (
    <BaseEmail
      preview={`${clienteRazaoSocial} moveu para ${ETAPA_LABEL[etapaNova] ?? etapaNova}`}
      heading={
        isPositiva ? "Contrato fechado!" :
        isNegativa ? "Indicação perdida" :
        "Indicação avançou no funil"
      }
    >
      <Text style={{ fontSize: 14, color: palette.secondary, margin: "0 0 16px 0", lineHeight: 1.5 }}>
        {isPositiva
          ? `Ótima notícia, ${parceiroNome}! A indicação de ${clienteRazaoSocial} resultou em contrato fechado.`
          : isNegativa
          ? `A indicação de ${clienteRazaoSocial} foi marcada como perdida.`
          : `A indicação de ${clienteRazaoSocial} avançou para a próxima etapa.`}
      </Text>

      <div style={{ backgroundColor: "#f5f4ef", borderRadius: 10, padding: "4px 0", marginBottom: 8 }}>
        <div style={{ padding: "0 12px" }}>
          <EmailRow label="Empresa" value={clienteRazaoSocial} />
          <EmailRow label="Etapa anterior" value={ETAPA_LABEL[etapaAnterior] ?? etapaAnterior} />
          <EmailRow label="Nova etapa" value={ETAPA_LABEL[etapaNova] ?? etapaNova} highlight />
        </div>
      </div>

      {motivo && (
        <>
          <Hr style={{ borderColor: "#e5e4df", margin: "16px 0" }} />
          <Text style={{ fontSize: 13, color: palette.secondary, margin: 0 }}>
            <strong>Observação:</strong> {motivo}
          </Text>
        </>
      )}

      <ActionButton href={`${appUrl}/indicacoes/${indicacaoId}`}>
        Ver indicação →
      </ActionButton>
    </BaseEmail>
  )
}

MudancaEtapaEmail.PreviewProps = {
  parceiroNome: "Denys Pereira",
  clienteRazaoSocial: "Acme Tecnologia Ltda",
  etapaAnterior: "negociacao",
  etapaNova: "fechada",
  motivo: null,
  appUrl: "https://portal.talent.rh",
  indicacaoId: "ind_123",
}
