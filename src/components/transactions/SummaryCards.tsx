import { TrendingUp, TrendingDown, Activity } from "lucide-react"
import { formatCurrency } from "@/lib/utils/loanCalculator"
import type { TransactionSummary } from "@/types/database.types"

interface SummaryCardsProps {
  summary: TransactionSummary | null
  loading: boolean
}

export function SummaryCards({ summary, loading }: SummaryCardsProps) {
  if (loading) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={i}
            className="animate-pulse-shimmer rounded-xl border border-border bg-gradient-to-r from-slate-100 via-slate-200 to-slate-100 bg-[length:200%_100%] p-6"
          >
            <div className="mb-3 h-4 w-20 rounded bg-slate-300" />
            <div className="h-7 w-28 rounded bg-slate-300" />
          </div>
        ))}
      </div>
    )
  }

  const cards = [
    {
      icon: TrendingUp,
      label: "Total Credits",
      value: formatCurrency(summary?.total_credits ?? 0),
      color: "text-success",
      bg: "bg-success/10",
    },
    {
      icon: TrendingDown,
      label: "Total Debits",
      value: formatCurrency(summary?.total_debits ?? 0),
      color: "text-destructive",
      bg: "bg-destructive/10",
    },
    {
      icon: Activity,
      label: "Net Flow",
      value: formatCurrency(summary?.net_flow ?? 0),
      color:
        (summary?.net_flow ?? 0) >= 0 ? "text-accent" : "text-destructive",
      bg: "bg-accent/10",
    },
  ]

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      {cards.map((card, i) => {
        const Icon = card.icon
        return (
          <div
            key={card.label}
            className="animate-fade-in-up rounded-xl border border-border bg-card p-5 shadow-sm"
            style={{ animationDelay: `${i * 80}ms` }}
          >
            <div className="mb-2 flex items-center justify-between">
              <span className="text-sm text-muted-foreground">{card.label}</span>
              <div className={`rounded-lg p-2 ${card.bg}`}>
                <Icon className={`h-4 w-4 ${card.color}`} />
              </div>
            </div>
            <p className={`text-xl font-bold ${card.color}`}>{card.value}</p>
          </div>
        )
      })}
    </div>
  )
}
