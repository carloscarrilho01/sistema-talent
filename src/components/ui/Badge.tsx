export type BadgeVariant = "default" | "success" | "warning" | "danger" | "info" | "muted"

interface BadgeProps {
  variant?: BadgeVariant
  children: React.ReactNode
  className?: string
}

const styles: Record<BadgeVariant, string> = {
  default: "bg-bg-surface text-text-primary border border-border",
  success: "bg-success-bg text-success",
  warning: "bg-warning-bg text-warning",
  danger:  "bg-danger-bg text-danger",
  info:    "bg-info-bg text-info",
  muted:   "bg-bg-surface text-text-muted",
}

export function Badge({ variant = "default", children, className = "" }: BadgeProps) {
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium ${styles[variant]} ${className}`}>
      {children}
    </span>
  )
}
