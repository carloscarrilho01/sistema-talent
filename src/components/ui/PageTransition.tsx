"use client"

import { motion } from "motion/react"
import { usePathname } from "next/navigation"

export function PageTransition({ children, className }: { children: React.ReactNode; className?: string }) {
  const pathname = usePathname()

  return (
    <motion.div
      key={pathname}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: "easeOut" }}
      className={className}
    >
      {children}
    </motion.div>
  )
}
