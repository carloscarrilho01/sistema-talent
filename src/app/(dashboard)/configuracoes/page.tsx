import { requireAdmin } from "@/lib/auth"
import { createClient } from "@/lib/supabase/server"
import { formatarMoeda } from "@/lib/comissoes"
import { Card } from "@/components/ui/Card"
import { FaixasConfig } from "@/components/configuracoes/FaixasConfig"
import { ParceirosConfig } from "@/components/configuracoes/ParceirosConfig"

export default async function ConfiguracoesPage() {
  await requireAdmin()
  const supabase = await createClient()

  const [{ data: faixas }, { data: parceiros }] = await Promise.all([
    supabase.from("faixas_repasse").select("*").is("parceiro_id", null).order("valor_minimo"),
    supabase.from("parceiros").select(`*, usuario:usuarios(id, nome, email, ativo)`).order("nome"),
  ])

  return (
    <div className="p-4 md:p-8 space-y-6 max-w-3xl">
      <div>
        <h1 className="text-xl font-semibold text-text-primary">Configurações</h1>
        <p className="text-sm text-text-secondary mt-0.5">Gerencie faixas de comissão e parceiros</p>
      </div>

      <section>
        <h2 className="text-sm font-semibold text-text-primary mb-3">Faixas de repasse (padrão)</h2>
        <FaixasConfig faixas={faixas ?? []} />
      </section>

      <section>
        <h2 className="text-sm font-semibold text-text-primary mb-3">Parceiros</h2>
        <ParceirosConfig parceiros={parceiros ?? []} />
      </section>
    </div>
  )
}
