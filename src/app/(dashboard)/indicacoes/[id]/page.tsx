import { requireAuth } from "@/lib/auth"
import { createClient } from "@/lib/supabase/server"
import { notFound } from "next/navigation"
import Link from "next/link"
import { ArrowLeft, Building2, User, Calendar, Clock } from "lucide-react"
import { EtapaBadge, ContratoBadge } from "@/components/ui/StatusBadge"
import { formatarCNPJ } from "@/lib/validacoes"
import { formatarMoeda } from "@/lib/comissoes"
import { format, formatDistanceToNow } from "date-fns"
import { ptBR } from "date-fns/locale"
import { ValidarIndicacaoBtn } from "@/components/indicacoes/ValidarIndicacaoBtn"
import { ComentarioForm } from "@/components/indicacoes/ComentarioForm"
import { EtapaActions } from "@/components/indicacoes/EtapaActions"
import { MarcarParcelaBtn } from "@/components/contratos/MarcarParcelaBtn"
import { FecharIndicacaoForm } from "@/components/contratos/FecharIndicacaoForm"
import type { EtapaIndicacao, TipoEvento } from "@/types"

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function DetalheIndicacaoPage({ params }: PageProps) {
  const { id } = await params
  const usuario = await requireAuth()
  const supabase = await createClient()

  const [{ data: indicacao }, { data: eventos }] = await Promise.all([
    supabase
      .from("indicacoes")
      .select(`
        *,
        cliente:clientes(id, razao_social, cnpj, fim_janela, data_primeiro_contrato),
        parceiro:parceiros(id, nome, usuario:usuarios(email)),
        contrato:contratos(
          id, servico, num_vagas, valor_total, faixa_percentual, repasse_total,
          dentro_janela, data_assinatura, previsao_conclusao, data_conclusao, status,
          parcelas(id, tipo, valor, status, recebido_em, repasse:repasses(id, valor, status))
        )
      `)
      .eq("id", id)
      .single(),
    supabase
      .from("eventos")
      .select("*, autor:usuarios(nome, perfil)")
      .eq("indicacao_id", id)
      .order("criado_em", { ascending: true }),
  ])

  if (!indicacao) notFound()

  const cliente = indicacao.cliente as Record<string, unknown>
  const parceiro = indicacao.parceiro as Record<string, unknown>
  const contrato = indicacao.contrato as Record<string, unknown> | null

  const isAdmin = usuario.perfil === "admin"
  const podeEditar = isAdmin || (indicacao.validada_em === null && indicacao.recusada_em === null)

  return (
    <div className="p-4 md:p-8 max-w-3xl space-y-6">
      {/* Header */}
      <div>
        <Link href="/indicacoes" className="inline-flex items-center gap-1.5 text-sm text-text-secondary hover:text-text-primary mb-4">
          <ArrowLeft className="w-4 h-4" />
          Indicações
        </Link>

        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-xl font-semibold text-text-primary">
              {String(cliente.razao_social)}
            </h1>
            <p className="text-sm text-text-secondary mt-0.5">
              CNPJ {formatarCNPJ(String(cliente.cnpj))} · indicado por {String((parceiro.usuario as Record<string, unknown>)?.email ?? parceiro.nome)}
            </p>
          </div>
          <EtapaBadge etapa={indicacao.etapa as EtapaIndicacao} />
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-5">
        {/* Coluna principal */}
        <div className="md:col-span-3 space-y-5">
          {/* Dados da empresa */}
          <div className="bg-bg-white rounded-2xl border border-border p-5 space-y-4">
            <h2 className="text-sm font-semibold text-text-primary flex items-center gap-2">
              <Building2 className="w-4 h-4 text-text-muted" />
              Empresa
            </h2>
            <div className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
              <div>
                <div className="text-text-muted text-xs mb-0.5">Razão social</div>
                <div className="text-text-primary font-medium">{String(cliente.razao_social)}</div>
              </div>
              <div>
                <div className="text-text-muted text-xs mb-0.5">CNPJ</div>
                <div className="text-text-primary">{formatarCNPJ(String(cliente.cnpj))}</div>
              </div>
              {indicacao.porte && (
                <div>
                  <div className="text-text-muted text-xs mb-0.5">Porte</div>
                  <div className="text-text-primary">{indicacao.porte}</div>
                </div>
              )}
              {indicacao.interesse && (
                <div>
                  <div className="text-text-muted text-xs mb-0.5">Interesse</div>
                  <div className="text-text-primary">{indicacao.interesse}</div>
                </div>
              )}
            </div>
          </div>

          {/* Decisor */}
          <div className="bg-bg-white rounded-2xl border border-border p-5 space-y-4">
            <h2 className="text-sm font-semibold text-text-primary flex items-center gap-2">
              <User className="w-4 h-4 text-text-muted" />
              Decisor apresentado
            </h2>
            <div className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
              <div>
                <div className="text-text-muted text-xs mb-0.5">Nome</div>
                <div className="text-text-primary font-medium">{indicacao.decisor_nome}</div>
              </div>
              {indicacao.decisor_cargo && (
                <div>
                  <div className="text-text-muted text-xs mb-0.5">Cargo</div>
                  <div className="text-text-primary">{indicacao.decisor_cargo}</div>
                </div>
              )}
              {indicacao.decisor_telefone && (
                <div>
                  <div className="text-text-muted text-xs mb-0.5">Telefone</div>
                  <div className="text-text-primary">{indicacao.decisor_telefone}</div>
                </div>
              )}
              {indicacao.decisor_email && (
                <div>
                  <div className="text-text-muted text-xs mb-0.5">E-mail</div>
                  <div className="text-text-primary">{indicacao.decisor_email}</div>
                </div>
              )}
            </div>
          </div>

          {/* Contrato (se fechada) */}
          {contrato && (
            <div className="bg-bg-white rounded-2xl border border-border p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-text-primary flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-text-muted" />
                  Contrato
                </h2>
                <ContratoBadge status={String(contrato.status) as "ativo" | "concluido" | "cancelado"} />
              </div>
              <div className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
                <div>
                  <div className="text-text-muted text-xs mb-0.5">Valor total</div>
                  <div className="text-text-primary font-semibold text-base">
                    {formatarMoeda(Number(contrato.valor_total))}
                  </div>
                </div>
                <div>
                  <div className="text-text-muted text-xs mb-0.5">Repasse previsto</div>
                  <div className="text-success font-semibold text-base">
                    {formatarMoeda(Number(contrato.repasse_total))} ({String(contrato.faixa_percentual)}%)
                  </div>
                </div>
                <div>
                  <div className="text-text-muted text-xs mb-0.5">Assinatura</div>
                  <div className="text-text-primary">
                    {format(new Date(String(contrato.data_assinatura)), "dd/MM/yyyy")}
                  </div>
                </div>
                {contrato.previsao_conclusao ? (
                  <div>
                    <div className="text-text-muted text-xs mb-0.5">Previsão de conclusão</div>
                    <div className="text-text-primary">
                      {format(new Date(String(contrato.previsao_conclusao)), "dd/MM/yyyy")}
                    </div>
                  </div>
                ) : null}
                <div>
                  <div className="text-text-muted text-xs mb-0.5">Serviço</div>
                  <div className="text-text-primary">{String(contrato.servico)}</div>
                </div>
                <div>
                  <div className="text-text-muted text-xs mb-0.5">Janela de parceria</div>
                  <div className={`text-text-primary ${contrato.dentro_janela ? "text-success" : "text-danger"}`}>
                    {contrato.dentro_janela ? "Dentro do prazo" : "Fora da janela"}
                  </div>
                </div>
              </div>

              {/* Parcelas */}
              {isAdmin && Array.isArray(contrato.parcelas) && (contrato.parcelas as unknown[]).length > 0 && (
                <div className="border-t border-border pt-4 mt-2">
                  <h3 className="text-xs font-semibold text-text-muted uppercase tracking-wide mb-3">Parcelas do cliente</h3>
                  <div className="space-y-2">
                    {(contrato.parcelas as Array<{
                      id: string
                      tipo: string
                      valor: number
                      status: string
                      recebido_em: string | null
                      repasse: { id: string; valor: number; status: string } | null
                    }>).map((p) => {
                      const parcelaRepasse = Array.isArray(p.repasse) ? p.repasse[0] : p.repasse
                      return (
                        <div key={p.id} className="flex items-center justify-between gap-2 text-sm">
                          <div>
                            <span className="font-medium text-text-primary capitalize">
                              {p.tipo === "entrada" ? "Entrada (50%)" : "Saldo (50%)"}
                            </span>
                            <span className="text-text-muted ml-2 text-xs">
                              {formatarMoeda(p.valor)}
                            </span>
                            {p.recebido_em && (
                              <span className="text-text-muted ml-2 text-xs">
                                · recebida {format(new Date(p.recebido_em), "dd/MM/yyyy")}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 flex-shrink-0">
                            {p.status === "pendente" ? (
                              <MarcarParcelaBtn
                                parcelaId={p.id}
                                tipo={p.tipo as "entrada" | "saldo"}
                                valor={p.valor}
                              />
                            ) : (
                              <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                                p.status === "recebida"
                                  ? "bg-success-bg text-success"
                                  : "bg-bg-base text-text-muted"
                              }`}>
                                {p.status}
                              </span>
                            )}
                            {parcelaRepasse && (
                              <span className={`text-xs font-medium ${
                                parcelaRepasse.status === "pago" ? "text-success" :
                                parcelaRepasse.status === "liberado" ? "text-warning" :
                                "text-text-muted"
                              }`}>
                                repasse {parcelaRepasse.status}
                              </span>
                            )}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Linha do tempo */}
          <div className="bg-bg-white rounded-2xl border border-border p-5">
            <h2 className="text-sm font-semibold text-text-primary mb-4 flex items-center gap-2">
              <Clock className="w-4 h-4 text-text-muted" />
              Linha do tempo
            </h2>
            <div className="space-y-4">
              {eventos?.map((evento) => {
                const autor = evento.autor as Record<string, unknown>
                return (
                  <div key={evento.id} className="flex gap-3">
                    <div className="flex flex-col items-center">
                      <div className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${
                        evento.tipo === "comentario" ? "bg-info" :
                        evento.tipo === "contestacao" ? "bg-warning" :
                        "bg-text-muted"
                      }`} />
                      <div className="w-px flex-1 bg-border mt-1" />
                    </div>
                    <div className="pb-4 flex-1">
                      <p className="text-sm text-text-primary">{evento.texto}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-xs text-text-muted">
                          {String(autor?.nome ?? "Sistema")}
                        </span>
                        <span className="text-xs text-text-muted">·</span>
                        <span className="text-xs text-text-muted">
                          {formatDistanceToNow(new Date(evento.criado_em), {
                            locale: ptBR, addSuffix: true,
                          })}
                        </span>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>

            <ComentarioForm indicacaoId={id} />
          </div>
        </div>

        {/* Coluna lateral — Ações */}
        {isAdmin && (
          <div className="md:col-span-2 space-y-4">
            {/* Validar / Recusar */}
            {indicacao.etapa === "indicada" && !indicacao.validada_em && !indicacao.recusada_em && (
              <ValidarIndicacaoBtn indicacaoId={id} />
            )}

            {/* Registrar contrato — aparece quando fechada e ainda sem contrato */}
            {indicacao.etapa === "fechada" && !contrato && (
              <div className="bg-bg-white rounded-2xl border-2 border-accent p-5 space-y-4">
                <div>
                  <h3 className="text-sm font-semibold text-text-primary">Registrar contrato</h3>
                  <p className="text-xs text-text-secondary mt-1">
                    Preencha abaixo para gerar as parcelas e os repasses automaticamente.
                  </p>
                </div>
                <FecharIndicacaoForm
                  indicacaoId={id}
                  clienteNome={String(cliente.razao_social)}
                />
              </div>
            )}

            {/* Stepper + ações rápidas de etapa */}
            <EtapaActions
              indicacaoId={id}
              etapaAtual={indicacao.etapa as EtapaIndicacao}
            />
          </div>
        )}
      </div>
    </div>
  )
}
