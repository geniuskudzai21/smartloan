import type { LucideIcon } from "lucide-react"
import { TrendingUp, TrendingDown } from "lucide-react"
import { cn } from "@/lib/utils"
import { useCountUp } from "@/hooks/useCountUp"

type StatCardColor = "primary" | "accent" | "warning" | "danger" | "success"

interface StatCardProps {
  title: string
  icon: LucideIcon
  value: string | number
  trend?: {
    value: number
    direction: "up" | "down"
    label: string
  }
  color?: StatCardColor
  loading?: boolean
}

const accentBorderMap: Record<StatCardColor, string> = {
  primary: "border-l-primary",
  accent: "border-l-accent",
  warning: "border-l-warning",
  danger: "border-l-destructive",
  success: "border-l-success",
}

const iconBgMap: Record<StatCardColor, string> = {
  primary: "bg-primary/10 text-primary",
  accent: "bg-accent/10 text-accent",
  warning: "bg-warning/10 text-warning",
  danger: "bg-destructive/10 text-destructive",
  success: "bg-success/10 text-success",
}

function formatDisplayValue(value: string | number): string {
  if (typeof value === "string") return value
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`
  if (value >= 1_000) return `${(value / 1_000).toFixed(1)}K`
  return String(value)
}

export function StatCard({
  title,
  icon: Icon,
  value,
  trend,
  color = "primary",
  loading = false,
}: StatCardProps) {
  const numValue = typeof value === "number" ? value : 0
  const displayValue = typeof value === "string" ? value : value
  const counted = useCountUp(numValue, 600, !loading && typeof value === "number")

  if (loading) {
    return (
      <div className="relative overflow-hidden rounded-xl border border-border bg-card shadow-sm">
        <div className="animate-pulse-shimmer bg-gradient-to-r from-slate-100 via-slate-200 to-slate-100 bg-[length:200%_100%] p-6">
          <div className="mb-4 h-4 w-24 rounded bg-slate-300" />
          <div className="mb-2 h-8 w-32 rounded bg-slate-300" />
          <div className="h-3 w-20 rounded bg-slate-300" />
        </div>
      </div>
    )
  }

  return (
    <div
      className={cn(
        "rounded-xl border border-border bg-card shadow-sm transition-all duration-200 ease-in-out hover:shadow-md",
        "border-l-[3px]",
        accentBorderMap[color],
      )}
    >
      <div className="p-6">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-sm font-medium text-muted-foreground">
              {title}
            </p>
            <p className="animate-count-up text-2xl font-bold text-foreground">
              {typeof value === "number" ? formatDisplayValue(counted) : displayValue}
            </p>
          </div>
          <div className={cn("rounded-lg p-2.5", iconBgMap[color])}>
            <Icon className="h-5 w-5" />
          </div>
        </div>
        {trend && (
          <div className="mt-3 flex items-center gap-1.5">
            {trend.direction === "up" ? (
              <TrendingUp className="h-4 w-4 text-success" />
            ) : (
              <TrendingDown className="h-4 w-4 text-destructive" />
            )}
            <span
              className={cn(
                "text-sm font-medium",
                trend.direction === "up" ? "text-success" : "text-destructive",
              )}
            >
              {trend.value}%
            </span>
            <span className="text-xs text-muted-foreground">{trend.label}</span>
          </div>
        )}
      </div>
    </div>
  )
}
