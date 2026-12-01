import { Text, Hr } from "@react-email/components"
import React from "react"
import { BaseEmail, ActionButton, palette } from "./base"

interface Props {
  nome: string
  inviteUrl: string
}

export default function ConviteParceiroEmail({ nome, inviteUrl }: Props) {
  return (
    <BaseEmail
      preview={`${nome}, você foi convidado para o Portal de Parcerias talent.rh`}
      heading="Bem-vindo ao Portal de Parcerias"
    >
      <Text style={{ fontSize: 14, color: palette.secondary, margin: "0 0 12px 0", lineHeight: 1.6 }}>
        Olá, <strong style={{ color: palette.primary }}>{nome}</strong>!
      </Text>

      <Text style={{ fontSize: 14, color: palette.secondary, margin: "0 0 16px 0", lineHeight: 1.6 }}>
        Você foi convidado para acessar o <strong style={{ color: palette.primary }}>Portal de Parcerias talent.rh</strong>, onde poderá acompanhar suas indicações, contratos e comissões em tempo real.
      </Text>

      <Hr style={{ borderColor: palette.border, margin: "20px 0" }} />

      <Text style={{ fontSize: 13, color: palette.muted, margin: "0 0 4px 0" }}>
        Clique no botão abaixo para criar sua senha e acessar o portal:
      </Text>

      <ActionButton href={inviteUrl}>
        Aceitar convite →
      </ActionButton>

      <Hr style={{ borderColor: palette.border, margin: "24px 0 16px 0" }} />

      <Text style={{ fontSize: 12, color: palette.muted, margin: 0, lineHeight: 1.5 }}>
        Este link é de uso único e expira em 24 horas. Se você não esperava este convite, pode ignorar este e-mail.
      </Text>
    </BaseEmail>
  )
}

ConviteParceiroEmail.PreviewProps = {
  nome: "Denys Pereira",
  inviteUrl: "https://sistema-talent.vercel.app/dashboard",
}
