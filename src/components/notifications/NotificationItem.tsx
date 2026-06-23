import { CheckCircle2, XCircle, AlertTriangle, FileX, ShieldCheck, Sparkles, type LucideIcon } from "lucide-react"
import { cn } from "@/lib/utils"
import type { Notification } from "@/types/database.types"

interface NotificationTypeConfig {
  icon: LucideIcon
  bgClass: string
}

const notifTypeConfig: Record<string, NotificationTypeConfig> = {
  loan_approved: { icon: CheckCircle2, bgClass: "bg-emerald-100 text-emerald-700" },
  loan_declined: { icon: XCircle, bgClass: "bg-red-100 text-red-700" },
  payment_overdue: { icon: AlertTriangle, bgClass: "bg-amber-100 text-amber-700" },
  document_rejected: { icon: FileX, bgClass: "bg-red-100 text-red-700" },
  kyc_successful: { icon: ShieldCheck, bgClass: "bg-emerald-100 text-emerald-700" },
  new_loan_offer: { icon: Sparkles, bgClass: "bg-teal-100 text-teal-700" },
}

function getConfig(type: string): NotificationTypeConfig {
  return notifTypeConfig[type] ?? { icon: CheckCircle2, bgClass: "bg-slate-100 text-slate-600" }
}

function formatRelativeTime(dateStr: string): string {
  const now = Date.now()
  const date = new Date(dateStr).getTime()
  const diffMs = now - date
  const diffSec = Math.floor(diffMs / 1000)
  const diffMin = Math.floor(diffSec / 60)
  const diffHour = Math.floor(diffMin / 60)
  const diffDay = Math.floor(diffHour / 24)
  const diffWeek = Math.floor(diffDay / 7)

  if (diffSec < 60) return "Just now"
  if (diffMin < 60) return `${diffMin}m ago`
  if (diffHour < 24) return `${diffHour}h ago`
  if (diffDay < 7) return `${diffDay}d ago`
  if (diffWeek < 5) return `${diffWeek}w ago`
  return new Date(dateStr).toLocaleDateString("en-US", { month: "short", day: "numeric" })
}

interface NotificationItemProps {
  notification: Notification
  onMarkRead: (id: string) => void
  onClick: (notification: Notification) => void
  index: number
}

export function NotificationItem({ notification, onMarkRead, onClick, index }: NotificationItemProps) {
  const { icon: Icon, bgClass } = getConfig(notification.type)

  function handleClick() {
    if (!notification.is_read) {
      onMarkRead(notification.id)
    }
    onClick(notification)
  }

  return (
    <div
      style={{ animationDelay: `${index * 80}ms` }}
      className={cn(
        "animate-fade-in-up cursor-pointer rounded-xl border p-4 transition-all duration-300",
        notification.is_read
          ? "border-border bg-slate-50"
          : "border-l-accent border-l-[3px] bg-blue-50 shadow-sm",
      )}
      onClick={handleClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") handleClick()
      }}
    >
      <div className="flex items-start gap-3">
        <div className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-full", bgClass)}>
          <Icon className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <p
              className={cn(
                "text-sm",
                notification.is_read ? "text-muted-foreground" : "font-semibold text-foreground",
              )}
            >
              {notification.title}
            </p>
            <span className="shrink-0 whitespace-nowrap text-xs text-muted-foreground">
              {formatRelativeTime(notification.created_at)}
            </span>
          </div>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {notification.body}
          </p>
        </div>
      </div>
    </div>
  )
}
