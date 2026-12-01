import { Resend } from "resend"
import { render } from "@react-email/render"
import * as nodemailer from "nodemailer"
import React from "react"

const FROM_RESEND = "Portal talent.rh <parceiros@talent.rh>"
const FROM_GMAIL  = `Portal talent.rh <${process.env.GMAIL_USER}>`

function getResend(): Resend | null {
  if (!process.env.RESEND_API_KEY) return null
  return new Resend(process.env.RESEND_API_KEY)
}

function getGmail(): nodemailer.Transporter<nodemailer.SentMessageInfo> | null {
  if (!process.env.GMAIL_USER || !process.env.GMAIL_APP_PASSWORD) return null
  return nodemailer.createTransport({
    service: "gmail",
    auth: { user: process.env.GMAIL_USER, pass: process.env.GMAIL_APP_PASSWORD },
  })
}

async function sendEmail(to: string, subject: string, component: React.ReactElement) {
  const html = await render(component)

  // Tenta Gmail primeiro (não exige domínio verificado)
  const gmail = getGmail()
  if (gmail) {
    try {
      await gmail.sendMail({ from: FROM_GMAIL, to, subject, html })
      return
    } catch (err) {
      console.error("[email] Erro Gmail:", err)
    }
  }

  // Fallback: Resend (exige domínio verificado)
  const resend = getResend()
  if (!resend) {
    console.warn("[email] Nenhum provedor configurado — e-mail não enviado:", subject)
    return
  }
  const { error } = await resend.emails.send({ from: FROM_RESEND, to, subject, html })
  if (error) console.error("[email] Erro Resend:", error)
}

// ─── Helpers de disparo ───────────────────────────────────────────────────────

import ConviteParceiroEmail from "./ConviteParceiroEmail"
import NovaIndicacaoEmail from "./NovaIndicacaoEmail"
import MudancaEtapaEmail from "./MudancaEtapaEmail"
import ComissaoLiberadaEmail from "./ComissaoLiberadaEmail"
import ComissaoPagaEmail from "./ComissaoPagaEmail"
import { formatarMoeda } from "@/lib/comissoes"
import { format } from "date-fns"
import { ptBR } from "date-fns/locale"

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? ""

export async function enviarEmailConviteParceiro(params: {
  nome: string
  email: string
  inviteUrl: string
}) {
  await sendEmail(
    params.email,
    "Convite para o Portal de Parcerias — talent.rh",
    React.createElement(ConviteParceiroEmail, { nome: params.nome, inviteUrl: params.inviteUrl })
  )
}

export async function enviarEmailNovaIndicacao(params: {
  adminEmail: string
  parceiroNome: string
  clienteRazaoSocial: string
  clienteCnpj: string
  decisorNome: string
  indicacaoId: string
}) {
  await sendEmail(
    params.adminEmail,
    `Nova indicação: ${params.clienteRazaoSocial}`,
    React.createElement(NovaIndicacaoEmail, { ...params, appUrl: APP_URL })
  )
}

export async function enviarEmailMudancaEtapa(params: {
  parceiroEmail: string
  parceiroNome: string
  clienteRazaoSocial: string
  etapaAnterior: string
  etapaNova: string
  motivo?: string | null
  indicacaoId: string
}) {
  await sendEmail(
    params.parceiroEmail,
    `Indicação ${params.clienteRazaoSocial}: ${params.etapaNova}`,
    React.createElement(MudancaEtapaEmail, { ...params, appUrl: APP_URL })
  )
}

export async function enviarEmailComissaoLiberada(params: {
  parceiroEmail: string
  parceiroNome: string
  clienteRazaoSocial: string
  servico: string
  tipoParcela: "entrada" | "saldo"
  valorRepasse: number
  indicacaoId: string
}) {
  await sendEmail(
    params.parceiroEmail,
    `Comissão liberada: ${formatarMoeda(params.valorRepasse)} — ${params.clienteRazaoSocial}`,
    React.createElement(ComissaoLiberadaEmail, {
      parceiroNome: params.parceiroNome,
      clienteRazaoSocial: params.clienteRazaoSocial,
      servico: params.servico,
      tipoParcela: params.tipoParcela,
      valorRepasse: formatarMoeda(params.valorRepasse),
      appUrl: APP_URL,
      indicacaoId: params.indicacaoId,
    })
  )
}

export async function enviarEmailComissaoPaga(params: {
  parceiroEmail: string
  parceiroNome: string
  valorTotal: number
  dataPagamento: string
  comprovanteUrl?: string | null
}) {
  await sendEmail(
    params.parceiroEmail,
    `Pagamento efetuado: ${formatarMoeda(params.valorTotal)}`,
    React.createElement(ComissaoPagaEmail, {
      parceiroNome: params.parceiroNome,
      valorTotal: formatarMoeda(params.valorTotal),
      dataPagamento: format(new Date(params.dataPagamento), "dd/MM/yyyy", { locale: ptBR }),
      comprovanteUrl: params.comprovanteUrl,
      appUrl: APP_URL,
    })
  )
}
