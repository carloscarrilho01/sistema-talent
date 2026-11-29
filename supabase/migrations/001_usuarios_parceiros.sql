-- ============================================================
-- 001 — Usuários, Parceiros e Faixas de Repasse
-- ============================================================

-- Tabela de usuários (espelha auth.users do Supabase)
CREATE TABLE IF NOT EXISTS public.usuarios (
  id          UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  nome        TEXT NOT NULL,
  email       TEXT NOT NULL UNIQUE,
  perfil      TEXT NOT NULL CHECK (perfil IN ('admin', 'parceiro')),
  ativo       BOOLEAN NOT NULL DEFAULT true,
  criado_em   TIMESTAMPTZ NOT NULL DEFAULT now(),
  atualizado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Tabela de parceiros (1:1 com usuario onde perfil = 'parceiro')
CREATE TABLE IF NOT EXISTS public.parceiros (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id      UUID NOT NULL UNIQUE REFERENCES public.usuarios(id) ON DELETE CASCADE,
  nome            TEXT NOT NULL,
  cpf_cnpj        TEXT,
  chave_pix       TEXT,
  inicio_parceria DATE NOT NULL DEFAULT CURRENT_DATE,
  criado_em       TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Faixas de repasse configuráveis (padrão por parceiro ou global)
CREATE TABLE IF NOT EXISTS public.faixas_repasse (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  parceiro_id     UUID REFERENCES public.parceiros(id) ON DELETE CASCADE,
  valor_minimo    BIGINT NOT NULL,     -- em centavos
  valor_maximo    BIGINT,              -- em centavos; NULL = sem limite superior
  percentual      NUMERIC(5,2) NOT NULL CHECK (percentual > 0 AND percentual <= 100),
  vigente_desde   DATE NOT NULL DEFAULT CURRENT_DATE,
  criado_em       TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT faixas_repasse_minimo_lt_maximo CHECK (valor_maximo IS NULL OR valor_maximo > valor_minimo)
);

-- Seed das faixas padrão (globais, parceiro_id = NULL)
INSERT INTO public.faixas_repasse (valor_minimo, valor_maximo, percentual)
VALUES
  (0,        500000,  15),
  (500001,   1000000, 15),
  (1000001,  2000000, 20),
  (2000001,  4000000, 25),
  (4000001,  NULL,    30)
ON CONFLICT DO NOTHING;

-- Trigger: atualiza atualizado_em em usuarios
CREATE OR REPLACE FUNCTION public.set_atualizado_em()
RETURNS TRIGGER AS $$
BEGIN
  NEW.atualizado_em = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER usuarios_atualizado_em
  BEFORE UPDATE ON public.usuarios
  FOR EACH ROW EXECUTE FUNCTION public.set_atualizado_em();
