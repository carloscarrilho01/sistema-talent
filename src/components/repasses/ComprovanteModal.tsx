"use client"

import { Modal } from "@/components/ui/Modal"
import { formatarMoeda } from "@/lib/comissoes"
import { format } from "date-fns"
import { ptBR } from "date-fns/locale"
import { FileText, Download } from "lucide-react"
import { Button } from "@/components/ui/Button"

interface Props {
  open: boolean
  onClose: () => void
  comprovante: {
    id: string
    data: string
    valor_total: number
    comprovante_url: string | null
  } | null
}

export function ComprovanteModal({ open, onClose, comprovante }: Props) {
  if (!comprovante) return null

  return (
    <Modal open={open} onClose={onClose} title="Comprovante de pagamento">
      <div className="space-y-4">
        <div className="bg-success-bg rounded-xl p-4 space-y-2">
          <div className="flex items-center gap-2 text-success mb-3">
            <FileText className="w-4 h-4" />
            <span className="text-sm font-medium">Pagamento confirmado</span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-text-secondary">Data</span>
            <span className="font-medium text-text-primary">
              {format(new Date(comprovante.data), "dd 'de' MMMM 'de' yyyy", { locale: ptBR })}
            </span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-text-secondary">Valor pago</span>
            <span className="font-semibold text-success text-base">
              {formatarMoeda(comprovante.valor_total)}
            </span>
          </div>
        </div>

        {comprovante.comprovante_url ? (
          <a
            href={comprovante.comprovante_url}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full"
          >
            <Button variant="secondary" className="w-full gap-2">
              <Download className="w-4 h-4" />
              Baixar comprovante
            </Button>
          </a>
        ) : (
          <p className="text-sm text-text-muted text-center py-2">
            Nenhum arquivo de comprovante anexado.
          </p>
        )}
      </div>
    </Modal>
  )
}
