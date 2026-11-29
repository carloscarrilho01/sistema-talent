import { Text, Hr } from "@react-email/components"
import React from "react"
import { BaseEmail, EmailRow, ActionButton, palette } from "./base"

interface Props {
  parceiroNome: string
  valorTotal: string
  dataPagamento: string
  comprovanteUrl?: string | null
  appUrl: string
}

export default function ComissaoPagaEmail({
  parceiroNome,
  valorTotal,
  dataPagamento,
  comprovanteUrl,
  appUrl,
}: Props) {
  return (
    <BaseEmail
      preview={`Pagamento de ${valorTotal} realizado em ${dataPagamento}`}
      heading="Pagamento efetuado"
    >
      <Text style={{ fontSize: 14, color: palette.secondary, margin: "0 0 16px 0", lineHeight: 1.5 }}>
        {parceiroNome}, o pagamento da sua comissão foi realizado com sucesso.
      </Text>

      <div style={{ backgroundColor: "#f0fdf4", borderRadius: 10, padding: "16px", marginBottom: 16, border: "1px solid #bbf7d0" }}>
        <Text style={{ fontSize: 24, fontWeight: 700, color: palette.success, margin: "0 0 4px 0", textAlign: "center" }}>
          {valorTotal}
        </Text>
        <Text style={{ fontSize: 12, color: "#16a34a", margin: 0, textAlign: "center" }}>
          Pago em {dataPagamento}
        </Text>
      </div>

      {comprovanteUrl && (
        <>
          <Hr style={{ borderColor: "#e5e4df", margin: "16px 0" }} />
          <Text style={{ fontSize: 13, color: palette.secondary, margin: 0 }}>
            O comprovante de pagamento está disponível no portal.
          </Text>
        </>
      )}

      <ActionButton href={`${appUrl}/extrato`}>
        Ver extrato →
      </ActionButton>
    </BaseEmail>
  )
}

ComissaoPagaEmail.PreviewProps = {
  parceiroNome: "Denys Pereira",
  valorTotal: "R$ 3.000,00",
  dataPagamento: "15/11/2025",
  comprovanteUrl: null,
  appUrl: "https://portal.talent.rh",
}
