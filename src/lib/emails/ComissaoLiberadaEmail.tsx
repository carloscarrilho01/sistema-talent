import { Text, Hr } from "@react-email/components"
import React from "react"
import { BaseEmail, EmailRow, ActionButton, palette } from "./base"

interface Props {
  parceiroNome: string
  clienteRazaoSocial: string
  servico: string
  tipoParcela: "entrada" | "saldo"
  valorRepasse: string
  appUrl: string
  indicacaoId: string
}

export default function ComissaoLiberadaEmail({
  parceiroNome,
  clienteRazaoSocial,
  servico,
  tipoParcela,
  valorRepasse,
  appUrl,
  indicacaoId,
}: Props) {
  return (
    <BaseEmail
      preview={`Comissão liberada: ${valorRepasse} referente a ${clienteRazaoSocial}`}
      heading="Comissão liberada para pagamento"
    >
      <Text style={{ fontSize: 14, color: palette.secondary, margin: "0 0 16px 0", lineHeight: 1.5 }}>
        {parceiroNome}, a parcela de <strong>{tipoParcela === "entrada" ? "entrada (50%)" : "saldo (50%)"}</strong> do contrato com <strong>{clienteRazaoSocial}</strong> foi recebida. Sua comissão foi liberada e será paga em breve.
      </Text>

      <div style={{ backgroundColor: "#f0fdf4", borderRadius: 10, padding: "16px", marginBottom: 16, border: "1px solid #bbf7d0" }}>
        <Text style={{ fontSize: 20, fontWeight: 700, color: palette.success, margin: "0 0 4px 0", textAlign: "center" }}>
          {valorRepasse}
        </Text>
        <Text style={{ fontSize: 12, color: "#16a34a", margin: 0, textAlign: "center" }}>
          Repasse {tipoParcela === "entrada" ? "de entrada" : "de saldo"} liberado
        </Text>
      </div>

      <div style={{ backgroundColor: "#f5f4ef", borderRadius: 10, padding: "4px 0", marginBottom: 8 }}>
        <div style={{ padding: "0 12px" }}>
          <EmailRow label="Empresa" value={clienteRazaoSocial} />
          <EmailRow label="Serviço" value={servico} />
          <EmailRow label="Parcela" value={tipoParcela === "entrada" ? "Entrada (50%)" : "Saldo (50%)"} />
          <EmailRow label="Valor do repasse" value={valorRepasse} highlight />
        </div>
      </div>

      <ActionButton href={`${appUrl}/extrato`}>
        Ver extrato de comissões →
      </ActionButton>
    </BaseEmail>
  )
}

ComissaoLiberadaEmail.PreviewProps = {
  parceiroNome: "Denys Pereira",
  clienteRazaoSocial: "Acme Tecnologia Ltda",
  servico: "Recrutamento e Seleção",
  tipoParcela: "entrada" as const,
  valorRepasse: "R$ 3.000,00",
  appUrl: "https://portal.talent.rh",
  indicacaoId: "ind_123",
}
