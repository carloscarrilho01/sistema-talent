"use client"

import { AnimatePresence, motion } from "motion/react"
import { useState, useEffect } from "react"

export function SplashScreen() {
  const [visible, setVisible] = useState(true)

  useEffect(() => {
    const timer = setTimeout(() => setVisible(false), 900)
    return () => clearTimeout(timer)
  }, [])

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          className="fixed inset-0 z-[200] flex flex-col items-center justify-center"
          style={{ backgroundColor: "#0b3d2e" }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.5, ease: "easeInOut" }}
        >
          <motion.div
            className="text-center"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: "easeOut" }}
          >
            <div className="text-white text-3xl font-bold tracking-wide">talent.rh</div>
            <div className="mt-1.5 text-xs tracking-[0.3em] uppercase" style={{ color: "#8aad9b" }}>
              Parcerias
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
