"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { useRouter } from "next/navigation"
import type { Usuario } from "@/types"

interface NavItem {
  label: string
  href: string
  adminOnly?: boolean
}

const NAV_ADMIN: NavItem[] = [
  { label: "Painel",        href: "/dashboard" },
  { label: "Indicações",    href: "/indicacoes" },
  { label: "Repasses",      href: "/extrato" },
  { label: "Configurações", href: "/configuracoes", adminOnly: true },
]

const NAV_PARCEIRO: NavItem[] = [
  { label: "Início",        href: "/dashboard" },
  { label: "Indicações",    href: "/indicacoes" },
  { label: "Extrato",       href: "/extrato" },
]

export function Sidebar({ usuario }: { usuario: Usuario }) {
  const pathname = usePathname()
  const router = useRouter()
  const supabase = createClient()

  async function handleLogout() {
    await supabase.auth.signOut()
    router.push("/login")
    router.refresh()
  }

  const itens = usuario.perfil === "admin" ? NAV_ADMIN : NAV_PARCEIRO

  return (
    <aside className="flex flex-col h-full w-52 bg-sidebar-bg">
      {/* Logo */}
      <div className="px-5 py-5 mb-1">
        <div className="text-sm font-bold text-white leading-none tracking-wide">talent.rh</div>
        <div className="text-xs text-sidebar-muted mt-0.5">Parcerias</div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-2 space-y-0.5">
        {itens.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(item.href + "/")
          return (
            <Link
              key={item.href}
              href={item.href}
              prefetch={true}
              className={`flex items-center px-3 py-2 rounded-lg text-sm transition-colors ${
                isActive
                  ? "bg-sidebar-active text-white font-medium"
                  : "text-sidebar-text hover:bg-sidebar-hover hover:text-white"
              }`}
            >
              {item.label}
            </Link>
          )
        })}
      </nav>

      {/* Usuário + Logout */}
      <div className="px-2 py-3 border-t border-white/10">
        <div className="px-3 py-2 mb-1">
          <div className="text-xs font-medium text-white truncate">{usuario.nome}</div>
          <div className="text-[11px] text-sidebar-muted truncate">{usuario.email}</div>
        </div>
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-sidebar-text hover:bg-sidebar-hover hover:text-white transition-colors"
        >
          Sair
        </button>
      </div>
    </aside>
  )
}
