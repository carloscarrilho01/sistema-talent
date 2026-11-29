-- ============================================================
-- 004 — Repasses e Pagamentos ao Parceiro
-- ============================================================

-- Pagamentos ao parceiro (um pagamento pode quitar vários repasses)
CREATE TABLE IF NOT EXISTS public.pagamentos_parceiro (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  parceiro_id     UUID NOT NULL REFERENCES public.parceiros(id),
  data            DATE NOT NULL,
  valor_total     BIGINT NOT NULL,  -- em centavos
  comprovante_path TEXT,            -- path no Supabase Storage
  criado_em       TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_pagamentos_parceiro ON public.pagamentos_parceiro(parceiro_id);

-- Repasses (1:1 com parcela; uma parcela recebida → um repasse liberado)
CREATE TABLE IF NOT EXISTS public.repasses (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  parcela_id      UUID NOT NULL UNIQUE REFERENCES public.parcelas(id) ON DELETE CASCADE,
  parceiro_id     UUID NOT NULL REFERENCES public.parceiros(id),
  valor           BIGINT NOT NULL,         -- em centavos (50% do repasse total)
  status          TEXT NOT NULL DEFAULT 'previsto'
                  CHECK (status IN (
                    'previsto', 'liberado', 'pago',
                    'retido', 'ajustado', 'cancelado'
                  )),
  ajuste_valor    BIGINT,                  -- valor ajustado (se diferente)
  ajuste_motivo   TEXT,
  pagamento_id    UUID REFERENCES public.pagamentos_parceiro(id),
  criado_em       TIMESTAMPTZ NOT NULL DEFAULT now(),
  atualizado_em   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_repasses_parceiro   ON public.repasses(parceiro_id);
CREATE INDEX idx_repasses_status     ON public.repasses(status);
CREATE INDEX idx_repasses_pagamento  ON public.repasses(pagamento_id);

CREATE TRIGGER repasses_atualizado_em
  BEFORE UPDATE ON public.repasses
  FOR EACH ROW EXECUTE FUNCTION public.set_atualizado_em();

-- ─── Auditoria ──────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.auditoria (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tabela      TEXT NOT NULL,
  registro_id UUID NOT NULL,
  campo       TEXT NOT NULL,
  valor_antes JSONB,
  valor_depois JSONB,
  autor_id    UUID REFERENCES public.usuarios(id),
  criado_em   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_auditoria_tabela     ON public.auditoria(tabela, registro_id);
CREATE INDEX idx_auditoria_criado_em  ON public.auditoria(criado_em DESC);
