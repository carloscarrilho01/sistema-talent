-- ============================================================
-- 006 — Functions, Triggers e Utilitários
-- ============================================================

-- ─── Calcular repasse ao fechar contrato ────────────────────────────────────

CREATE OR REPLACE FUNCTION public.criar_parcelas_e_repasses()
RETURNS TRIGGER AS $$
DECLARE
  v_parceiro_id UUID;
  v_entrada_valor BIGINT;
  v_saldo_valor BIGINT;
  v_repasse_metade BIGINT;
  v_parcela_entrada_id UUID;
  v_parcela_saldo_id UUID;
BEGIN
  -- Busca parceiro pelo cliente
  SELECT c.parceiro_id INTO v_parceiro_id
  FROM public.clientes c WHERE c.id = NEW.cliente_id;

  -- 50/50 do valor total do contrato
  v_entrada_valor := NEW.valor_total / 2;
  v_saldo_valor   := NEW.valor_total - v_entrada_valor;

  -- 50% do repasse total para cada parcela
  v_repasse_metade := NEW.repasse_total / 2;

  -- Cria parcela de entrada
  INSERT INTO public.parcelas (contrato_id, tipo, percentual_contrato, valor)
  VALUES (NEW.id, 'entrada', 50, v_entrada_valor)
  RETURNING id INTO v_parcela_entrada_id;

  -- Cria parcela de saldo
  INSERT INTO public.parcelas (contrato_id, tipo, percentual_contrato, valor)
  VALUES (NEW.id, 'saldo', 50, v_saldo_valor)
  RETURNING id INTO v_parcela_saldo_id;

  -- Cria repasse previsto para entrada
  INSERT INTO public.repasses (parcela_id, parceiro_id, valor, status)
  VALUES (v_parcela_entrada_id, v_parceiro_id, v_repasse_metade, 'previsto');

  -- Cria repasse previsto para saldo
  INSERT INTO public.repasses (parcela_id, parceiro_id, valor, status)
  VALUES (v_parcela_saldo_id, v_parceiro_id, NEW.repasse_total - v_repasse_metade, 'previsto');

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER trigger_criar_parcelas_repasses
  AFTER INSERT ON public.contratos
  FOR EACH ROW EXECUTE FUNCTION public.criar_parcelas_e_repasses();

-- ─── Liberar repasse quando parcela é recebida ──────────────────────────────

CREATE OR REPLACE FUNCTION public.liberar_repasse_ao_receber_parcela()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status = 'recebida' AND OLD.status != 'recebida' THEN
    UPDATE public.repasses
    SET status = 'liberado', atualizado_em = now()
    WHERE parcela_id = NEW.id AND status = 'previsto';
  END IF;

  IF NEW.status = 'cancelada' AND OLD.status != 'cancelada' THEN
    UPDATE public.repasses
    SET status = 'cancelado', atualizado_em = now()
    WHERE parcela_id = NEW.id AND status IN ('previsto', 'liberado');
  END IF;

  IF NEW.status = 'retida' THEN
    UPDATE public.repasses
    SET status = 'retido', atualizado_em = now()
    WHERE parcela_id = NEW.id AND status = 'previsto';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER trigger_liberar_repasse
  AFTER UPDATE ON public.parcelas
  FOR EACH ROW EXECUTE FUNCTION public.liberar_repasse_ao_receber_parcela();

-- ─── Atualizar janela do cliente ao criar contrato ──────────────────────────

CREATE OR REPLACE FUNCTION public.atualizar_janela_cliente()
RETURNS TRIGGER AS $$
DECLARE
  v_tem_contrato_anterior BOOLEAN;
BEGIN
  -- Verifica se é o primeiro contrato do cliente
  SELECT EXISTS (
    SELECT 1 FROM public.contratos
    WHERE cliente_id = NEW.cliente_id
    AND id != NEW.id
    AND status != 'cancelado'
  ) INTO v_tem_contrato_anterior;

  IF NOT v_tem_contrato_anterior THEN
    -- Primeiro contrato: define janela de 12 meses
    UPDATE public.clientes
    SET
      data_primeiro_contrato = NEW.data_assinatura,
      fim_janela = NEW.data_assinatura + INTERVAL '1 year',
      atualizado_em = now()
    WHERE id = NEW.cliente_id;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER trigger_atualizar_janela
  AFTER INSERT ON public.contratos
  FOR EACH ROW EXECUTE FUNCTION public.atualizar_janela_cliente();

-- ─── Verificar CNPJ duplicado por parceiro ───────────────────────────────────

CREATE OR REPLACE FUNCTION public.verificar_cnpj_disponivel(
  p_cnpj TEXT,
  p_parceiro_id UUID
) RETURNS JSONB AS $$
DECLARE
  v_cliente public.clientes%ROWTYPE;
BEGIN
  SELECT * INTO v_cliente
  FROM public.clientes
  WHERE cnpj = p_cnpj AND parceiro_id = p_parceiro_id
  LIMIT 1;

  IF FOUND THEN
    RETURN jsonb_build_object(
      'disponivel', false,
      'cliente_id', v_cliente.id,
      'razao_social', v_cliente.razao_social
    );
  END IF;

  RETURN jsonb_build_object('disponivel', true);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- ─── Conceder acesso à função para usuários autenticados ────────────────────

GRANT EXECUTE ON FUNCTION public.verificar_cnpj_disponivel TO authenticated;
GRANT EXECUTE ON FUNCTION public.perfil_usuario TO authenticated;
GRANT EXECUTE ON FUNCTION public.parceiro_id_usuario TO authenticated;
