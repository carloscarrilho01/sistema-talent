"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/Button"
import { Send } from "lucide-react"

interface Props { indicacaoId: string }

export function ComentarioForm({ indicacaoId }: Props) {
  const router = useRouter()
  const [texto, setTexto] = useState("")
  const [loading, setLoading] = useState(false)

  async function enviar() {
    if (!texto.trim()) return
    setLoading(true)
    await fetch(`/api/indicacoes/${indicacaoId}/comentario`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ texto }),
    })
    setTexto("")
    setLoading(false)
    router.refresh()
  }

  return (
    <div className="mt-4 border-t border-border pt-4">
      <div className="flex gap-2 items-end">
        <textarea
          rows={2}
          placeholder="Adicionar comentário..."
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          className="flex-1 px-3 py-2 rounded-lg border border-border bg-bg-white text-text-primary placeholder:text-text-muted text-sm focus:outline-none focus:ring-2 focus:ring-accent resize-none"
        />
        <Button
          onClick={enviar}
          loading={loading}
          disabled={!texto.trim()}
          size="sm"
          className="flex-shrink-0"
        >
          <Send className="w-3.5 h-3.5" />
        </Button>
      </div>
    </div>
  )
}
