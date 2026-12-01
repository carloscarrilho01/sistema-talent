import { requireAuth } from "@/lib/auth"
import { Sidebar } from "@/components/dashboard/Sidebar"
import { MobileNav } from "@/components/dashboard/MobileNav"
import { PageTransition } from "@/components/ui/PageTransition"
import { SplashScreen } from "@/components/ui/SplashScreen"

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const usuario = await requireAuth()

  return (
    <div className="flex h-screen bg-bg-base">
      <SplashScreen />

      {/* Sidebar desktop */}
      <div className="hidden md:flex flex-shrink-0">
        <Sidebar usuario={usuario} />
      </div>

      {/* Conteúdo principal */}
      <PageTransition className="flex-1 overflow-y-auto pb-16 md:pb-0">
        {children}
      </PageTransition>

      {/* Nav mobile */}
      <MobileNav usuario={usuario} />
    </div>
  )
}
