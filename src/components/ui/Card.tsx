interface CardProps {
  children: React.ReactNode
  className?: string
  padding?: boolean
}

export function Card({ children, className = "", padding = true }: CardProps) {
  return (
    <div
      className={`bg-bg-white rounded-2xl border border-border shadow-card ${padding ? "p-5" : ""} ${className}`}
    >
      {children}
    </div>
  )
}
