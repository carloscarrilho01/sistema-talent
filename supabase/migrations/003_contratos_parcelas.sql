-- ============================================================
-- 003 — Contratos e Parcelas
-- ============================================================

CREATE TABLE IF NOT EXISTS public.contratos (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cliente_id          UUID NOT NULL REFERENCES public.clientes(id),
  indicacao_id        UUID NOT NULL UNIQUE REFERENCES public.indicacoes(id),

  servico             TEXT NOT NULL,
  num_vagas           INTEGER,
  valor_total         BIGINT NOT NULL,          -- em centavos

  -- Faixa congelada no momento da assinatura
  faixa_percentual    NUMERIC(5,2) NOT NULL,
  repasse_total       BIGINT NOT NULL,          -- em centavos

  dentro_janela       BOOLEAN NOT NULL DEFAULT false,

  data_assinatura     DATE NOT NULL,
  previsao_conclusao  DATE,
  data_conclusao      DATE,

  status              TEXT NOT NULL DEFAULT 'ativo'
                      CHECK (status IN ('ativo', 'concluido', 'cancelado')),

  pdf_path            TEXT,  -- path no Supabase Storage (bucket privado)

  cancelamento_data   DATE,
  cancelamento_motivo TEXT,

  criado_em           TIMESTAMPTZ NOT NULL DEFAULT now(),
  atualizado_em       TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_contratos_cliente     ON public.contratos(cliente_id);
CREATE INDEX idx_contratos_indicacao   ON public.contratos(indicacao_id);
CREATE INDEX idx_contratos_status      ON public.contratos(status);

CREATE TRIGGER contratos_atualizado_em
  BEFORE UPDATE ON public.contratos
  FOR EACH ROW EXECUTE FUNCTION public.set_atualizado_em();

-- ─── Parcelas ──────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.parcelas (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  contrato_id         UUID NOT NULL REFERENCES public.contratos(id) ON DELETE CASCADE,
  tipo                TEXT NOT NULL CHECK (tipo IN ('entrada', 'saldo')),
  percentual_contrato NUMERIC(5,2) NOT NULL DEFAULT 50,
  valor               BIGINT NOT NULL,          -- em centavos
  vencimento          DATE,
  recebido_em         DATE,
  valor_recebido      BIGINT,                   -- pode diferir do valor original
  status              TEXT NOT NULL DEFAULT 'pendente'
                      CHECK (status IN ('pendente', 'recebida', 'retida', 'cancelada')),
  criado_em           TIMESTAMPTZ NOT NULL DEFAULT now(),
  atualizado_em       TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT parcelas_contrato_tipo_unique UNIQUE (contrato_id, tipo)
);

CREATE INDEX idx_parcelas_contrato ON public.parcelas(contrato_id);
CREATE INDEX idx_parcelas_status   ON public.parcelas(status);

CREATE TRIGGER parcelas_atualizado_em
  BEFORE UPDATE ON public.parcelas
  FOR EACH ROW EXECUTE FUNCTION public.set_atualizado_em();
