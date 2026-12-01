"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Home, List, CreditCard } from "lucide-react"
import type { Usuario } from "@/types"

const NAV = [
  { label: "Início",    href: "/dashboard",  icon: Home },
  { label: "Indicações", href: "/indicacoes", icon: List },
  { label: "Extrato",   href: "/extrato",    icon: CreditCard },
]

export function MobileNav({ usuario }: { usuario: Usuario }) {
  const pathname = usePathname()
  void usuario

  return (
    <nav className="fixed bottom-0 inset-x-0 z-40 bg-bg-white border-t border-border flex md:hidden">
      {NAV.map((item) => {
        const isActive = pathname === item.href || pathname.startsWith(item.href + "/")
        return (
          <Link
            key={item.href}
            href={item.href}
            prefetch={true}
            className={`flex-1 flex flex-col items-center gap-1 py-3 text-[11px] font-medium transition-colors ${
              isActive ? "text-accent" : "text-text-muted"
            }`}
          >
            <item.icon className="w-5 h-5" />
            {item.label}
          </Link>
        )
      })}
    </nav>
  )
}
