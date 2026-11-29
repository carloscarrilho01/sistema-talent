import { Text, Hr } from "@react-email/components"
import React from "react"
import { BaseEmail, EmailRow, ActionButton, palette } from "./base"

interface Props {
  parceiroNome: string
  clienteRazaoSocial: string
  clienteCnpj: string
  decisorNome: string
  appUrl: string
  indicacaoId: string
}

export default function NovaIndicacaoEmail({
  parceiroNome,
  clienteRazaoSocial,
  clienteCnpj,
  decisorNome,
  appUrl,
  indicacaoId,
}: Props) {
  return (
    <BaseEmail
      preview={`Nova indicação de ${parceiroNome}: ${clienteRazaoSocial}`}
      heading="Nova indicação recebida"
    >
      <Text style={{ fontSize: 14, color: palette.secondary, margin: "0 0 16px 0", lineHeight: 1.5 }}>
        {parceiroNome} registrou uma nova indicação e aguarda validação.
      </Text>

      <div style={{ backgroundColor: "#f5f4ef", borderRadius: 10, padding: "4px 0", marginBottom: 8 }}>
        <div style={{ padding: "0 12px" }}>
          <EmailRow label="Empresa" value={clienteRazaoSocial} />
          <EmailRow label="CNPJ" value={clienteCnpj} />
          <EmailRow label="Decisor" value={decisorNome} />
          <EmailRow label="Parceiro" value={parceiroNome} />
        </div>
      </div>

      <Hr style={{ borderColor: "#e5e4df", margin: "16px 0" }} />

      <Text style={{ fontSize: 13, color: palette.muted, margin: 0 }}>
        Acesse o portal para validar ou recusar a indicação.
      </Text>

      <ActionButton href={`${appUrl}/indicacoes/${indicacaoId}`}>
        Ver indicação →
      </ActionButton>
    </BaseEmail>
  )
}

NovaIndicacaoEmail.PreviewProps = {
  parceiroNome: "Denys Pereira",
  clienteRazaoSocial: "Acme Tecnologia Ltda",
  clienteCnpj: "12.345.678/0001-90",
  decisorNome: "João Silva",
  appUrl: "https://portal.talent.rh",
  indicacaoId: "ind_123",
}
