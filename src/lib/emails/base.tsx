import {
  Html, Head, Body, Container, Section,
  Heading, Text, Hr, Link, Preview
} from "@react-email/components"
import React from "react"

const palette = {
  bg:        "#f5f4ef",
  white:     "#ffffff",
  primary:   "#1f1e1d",
  secondary: "#6b6a68",
  muted:     "#9b9a98",
  border:    "#e5e4df",
  success:   "#16a34a",
  warning:   "#d97706",
  danger:    "#dc2626",
}

interface BaseEmailProps {
  preview: string
  heading: string
  children: React.ReactNode
}

export function BaseEmail({ preview, heading, children }: BaseEmailProps) {
  return (
    <Html lang="pt-BR">
      <Head />
      <Preview>{preview}</Preview>
      <Body style={{ backgroundColor: palette.bg, fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif", margin: 0 }}>
        <Container style={{ maxWidth: 540, margin: "0 auto", padding: "32px 16px" }}>
          {/* Logo / wordmark */}
          <Section style={{ marginBottom: 24 }}>
            <Text style={{ fontSize: 14, fontWeight: 700, color: palette.primary, margin: 0, letterSpacing: "-0.3px" }}>
              talent<span style={{ color: palette.secondary }}>.rh</span>
            </Text>
          </Section>

          {/* Card */}
          <Section style={{ backgroundColor: palette.white, borderRadius: 16, border: `1px solid ${palette.border}`, padding: "28px 32px" }}>
            <Heading as="h1" style={{ fontSize: 18, fontWeight: 700, color: palette.primary, margin: "0 0 20px 0", lineHeight: 1.3 }}>
              {heading}
            </Heading>

            {children}
          </Section>

          {/* Footer */}
          <Section style={{ marginTop: 24 }}>
            <Text style={{ fontSize: 11, color: palette.muted, textAlign: "center", margin: 0 }}>
              Portal de Parcerias talent.rh · Este é um e-mail automático, não responda.
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  )
}

export function EmailRow({ label, value, highlight = false }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: `1px solid ${palette.border}` }}>
      <Text style={{ fontSize: 13, color: palette.secondary, margin: 0 }}>{label}</Text>
      <Text style={{ fontSize: 13, fontWeight: highlight ? 600 : 400, color: highlight ? palette.primary : palette.secondary, margin: 0 }}>
        {value}
      </Text>
    </div>
  )
}

export function ActionButton({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      style={{
        display: "inline-block",
        backgroundColor: palette.primary,
        color: palette.white,
        padding: "10px 24px",
        borderRadius: 10,
        fontSize: 13,
        fontWeight: 600,
        textDecoration: "none",
        marginTop: 20,
      }}
    >
      {children}
    </Link>
  )
}

export { palette }
