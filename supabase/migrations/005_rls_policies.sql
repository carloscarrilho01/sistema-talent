-- ============================================================
-- 005 — Row Level Security (isolamento por parceiro)
-- ============================================================

-- Habilitar RLS em todas as tabelas
ALTER TABLE public.usuarios         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.parceiros        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.faixas_repasse   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clientes         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.indicacoes       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.eventos          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contratos        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.parcelas         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.repasses         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pagamentos_parceiro ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.auditoria        ENABLE ROW LEVEL SECURITY;

-- ─── Helpers ────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.perfil_usuario()
RETURNS TEXT AS $$
  SELECT perfil FROM public.usuarios WHERE id = auth.uid()
$$ LANGUAGE sql SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION public.parceiro_id_usuario()
RETURNS UUID AS $$
  SELECT p.id FROM public.parceiros p
  JOIN public.usuarios u ON u.id = p.usuario_id
  WHERE u.id = auth.uid()
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- ─── Políticas: usuarios ────────────────────────────────────────────────────

CREATE POLICY "usuarios_select_own"
  ON public.usuarios FOR SELECT
  USING (id = auth.uid() OR public.perfil_usuario() = 'admin');

CREATE POLICY "usuarios_update_own"
  ON public.usuarios FOR UPDATE
  USING (id = auth.uid());

-- ─── Políticas: parceiros ────────────────────────────────────────────────────

CREATE POLICY "parceiros_select"
  ON public.parceiros FOR SELECT
  USING (
    usuario_id = auth.uid()
    OR public.perfil_usuario() = 'admin'
  );

CREATE POLICY "parceiros_insert_admin"
  ON public.parceiros FOR INSERT
  WITH CHECK (public.perfil_usuario() = 'admin');

CREATE POLICY "parceiros_update_admin"
  ON public.parceiros FOR UPDATE
  USING (public.perfil_usuario() = 'admin');

-- ─── Políticas: faixas_repasse ───────────────────────────────────────────────

CREATE POLICY "faixas_select_all"
  ON public.faixas_repasse FOR SELECT
  USING (true);

CREATE POLICY "faixas_manage_admin"
  ON public.faixas_repasse FOR ALL
  USING (public.perfil_usuario() = 'admin')
  WITH CHECK (public.perfil_usuario() = 'admin');

-- ─── Políticas: clientes ────────────────────────────────────────────────────

CREATE POLICY "clientes_select"
  ON public.clientes FOR SELECT
  USING (
    parceiro_id = public.parceiro_id_usuario()
    OR public.perfil_usuario() = 'admin'
  );

CREATE POLICY "clientes_insert"
  ON public.clientes FOR INSERT
  WITH CHECK (
    parceiro_id = public.parceiro_id_usuario()
    OR public.perfil_usuario() = 'admin'
  );

CREATE POLICY "clientes_update_admin"
  ON public.clientes FOR UPDATE
  USING (public.perfil_usuario() = 'admin');

-- ─── Políticas: indicacoes ───────────────────────────────────────────────────

CREATE POLICY "indicacoes_select"
  ON public.indicacoes FOR SELECT
  USING (
    parceiro_id = public.parceiro_id_usuario()
    OR public.perfil_usuario() = 'admin'
  );

CREATE POLICY "indicacoes_insert"
  ON public.indicacoes FOR INSERT
  WITH CHECK (
    parceiro_id = public.parceiro_id_usuario()
    OR public.perfil_usuario() = 'admin'
  );

CREATE POLICY "indicacoes_update_admin"
  ON public.indicacoes FOR UPDATE
  USING (public.perfil_usuario() = 'admin');

-- Parceiro pode atualizar apenas antes da validação (campos básicos)
CREATE POLICY "indicacoes_update_parceiro_pre_validacao"
  ON public.indicacoes FOR UPDATE
  USING (
    parceiro_id = public.parceiro_id_usuario()
    AND validada_em IS NULL
    AND recusada_em IS NULL
  );

-- ─── Políticas: eventos ─────────────────────────────────────────────────────

CREATE POLICY "eventos_select"
  ON public.eventos FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.indicacoes i
      WHERE i.id = indicacao_id
      AND (i.parceiro_id = public.parceiro_id_usuario() OR public.perfil_usuario() = 'admin')
    )
  );

CREATE POLICY "eventos_insert"
  ON public.eventos FOR INSERT
  WITH CHECK (
    autor_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.indicacoes i
      WHERE i.id = indicacao_id
      AND (i.parceiro_id = public.parceiro_id_usuario() OR public.perfil_usuario() = 'admin')
    )
  );

-- ─── Políticas: contratos ────────────────────────────────────────────────────

CREATE POLICY "contratos_select"
  ON public.contratos FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.clientes c
      WHERE c.id = cliente_id
      AND (c.parceiro_id = public.parceiro_id_usuario() OR public.perfil_usuario() = 'admin')
    )
  );

CREATE POLICY "contratos_manage_admin"
  ON public.contratos FOR ALL
  USING (public.perfil_usuario() = 'admin')
  WITH CHECK (public.perfil_usuario() = 'admin');

-- ─── Políticas: parcelas ────────────────────────────────────────────────────

CREATE POLICY "parcelas_select"
  ON public.parcelas FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.contratos ct
      JOIN public.clientes c ON c.id = ct.cliente_id
      WHERE ct.id = contrato_id
      AND (c.parceiro_id = public.parceiro_id_usuario() OR public.perfil_usuario() = 'admin')
    )
  );

CREATE POLICY "parcelas_manage_admin"
  ON public.parcelas FOR ALL
  USING (public.perfil_usuario() = 'admin')
  WITH CHECK (public.perfil_usuario() = 'admin');

-- ─── Políticas: repasses ────────────────────────────────────────────────────

CREATE POLICY "repasses_select"
  ON public.repasses FOR SELECT
  USING (
    parceiro_id = public.parceiro_id_usuario()
    OR public.perfil_usuario() = 'admin'
  );

CREATE POLICY "repasses_manage_admin"
  ON public.repasses FOR ALL
  USING (public.perfil_usuario() = 'admin')
  WITH CHECK (public.perfil_usuario() = 'admin');

-- ─── Políticas: pagamentos_parceiro ─────────────────────────────────────────

CREATE POLICY "pagamentos_select"
  ON public.pagamentos_parceiro FOR SELECT
  USING (
    parceiro_id = public.parceiro_id_usuario()
    OR public.perfil_usuario() = 'admin'
  );

CREATE POLICY "pagamentos_manage_admin"
  ON public.pagamentos_parceiro FOR ALL
  USING (public.perfil_usuario() = 'admin')
  WITH CHECK (public.perfil_usuario() = 'admin');

-- ─── Políticas: auditoria ────────────────────────────────────────────────────

CREATE POLICY "auditoria_select_admin"
  ON public.auditoria FOR SELECT
  USING (public.perfil_usuario() = 'admin');

CREATE POLICY "auditoria_insert_service"
  ON public.auditoria FOR INSERT
  WITH CHECK (true);  -- service role key faz os inserts
