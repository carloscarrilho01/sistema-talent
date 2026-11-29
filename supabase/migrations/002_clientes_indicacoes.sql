-- ============================================================
-- 002 — Clientes, Indicações e Eventos
-- ============================================================

-- Clientes (empresas indicadas)
-- A janela de 12 meses vale para todos os contratos da mesma empresa
CREATE TABLE IF NOT EXISTS public.clientes (
  id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  razao_social            TEXT NOT NULL,
  cnpj                    TEXT NOT NULL,
  parceiro_id             UUID NOT NULL REFERENCES public.parceiros(id),
  data_primeiro_contrato  DATE,
  fim_janela              DATE,  -- data_primeiro_contrato + 12 meses
  criado_em               TIMESTAMPTZ NOT NULL DEFAULT now(),
  atualizado_em           TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT clientes_cnpj_parceiro_unique UNIQUE (cnpj, parceiro_id)
);

CREATE INDEX idx_clientes_cnpj ON public.clientes(cnpj);
CREATE INDEX idx_clientes_parceiro ON public.clientes(parceiro_id);

-- Indicações
CREATE TABLE IF NOT EXISTS public.indicacoes (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cliente_id        UUID NOT NULL REFERENCES public.clientes(id),
  parceiro_id       UUID NOT NULL REFERENCES public.parceiros(id),

  -- Decisor apresentado
  decisor_nome      TEXT NOT NULL,
  decisor_cargo     TEXT,
  decisor_telefone  TEXT,
  decisor_email     TEXT,

  porte             TEXT,  -- nº funcionários ou porte estimado
  interesse         TEXT,  -- vagas ou serviço de interesse
  observacoes       TEXT,

  -- Funil de vendas
  etapa             TEXT NOT NULL DEFAULT 'indicada'
                    CHECK (etapa IN (
                      'indicada', 'validada', 'reuniao_diagnostico',
                      'proposta_enviada', 'negociacao', 'fechada', 'perdida'
                    )),

  validada_em       TIMESTAMPTZ,
  recusada_em       TIMESTAMPTZ,
  motivo_recusa     TEXT,
  motivo_perda      TEXT CHECK (motivo_perda IN (
                      'preco', 'timing', 'sem_resposta',
                      'escolheu_concorrente', 'outro'
                    )),

  -- Etapa do projeto (após fechar)
  etapa_projeto     TEXT CHECK (etapa_projeto IN ('em_andamento', 'concluida')),

  criado_em         TIMESTAMPTZ NOT NULL DEFAULT now(),
  atualizado_em     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_indicacoes_parceiro  ON public.indicacoes(parceiro_id);
CREATE INDEX idx_indicacoes_cliente   ON public.indicacoes(cliente_id);
CREATE INDEX idx_indicacoes_etapa     ON public.indicacoes(etapa);

-- Trigger atualizado_em
CREATE TRIGGER clientes_atualizado_em
  BEFORE UPDATE ON public.clientes
  FOR EACH ROW EXECUTE FUNCTION public.set_atualizado_em();

CREATE TRIGGER indicacoes_atualizado_em
  BEFORE UPDATE ON public.indicacoes
  FOR EACH ROW EXECUTE FUNCTION public.set_atualizado_em();

-- ─── Eventos (linha do tempo) ───────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.eventos (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  indicacao_id    UUID NOT NULL REFERENCES public.indicacoes(id) ON DELETE CASCADE,
  tipo            TEXT NOT NULL CHECK (tipo IN (
                    'mudanca_etapa', 'comentario', 'contestacao',
                    'validacao', 'recusa'
                  )),
  autor_id        UUID NOT NULL REFERENCES public.usuarios(id),
  texto           TEXT NOT NULL,
  metadata        JSONB,
  criado_em       TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_eventos_indicacao ON public.eventos(indicacao_id);
CREATE INDEX idx_eventos_criado_em ON public.eventos(criado_em DESC);
