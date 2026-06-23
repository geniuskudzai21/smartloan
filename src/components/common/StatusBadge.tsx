import { CheckCircle2, XCircle, Clock, Eye, Sparkles, Landmark, AlertTriangle } from "lucide-react"
import { cn } from "@/lib/utils"

type StatusBadgeStatus =
  | "approved"
  | "kyc_successful"
  | "rejected"
  | "pending"
  | "draft"
  | "submitted"
  | "under_review"
  | "ai_assessed"
  | "disbursed"
  | "payment_overdue"

interface StatusBadgeProps {
  status: StatusBadgeStatus
  size?: "sm" | "md" | "lg"
}

const statusConfig: Record<
  StatusBadgeStatus,
  { icon: typeof CheckCircle2; className: string; label: string }
> = {
  approved: {
    icon: CheckCircle2,
    className: "bg-emerald-100 text-emerald-700",
    label: "Approved",
  },
  kyc_successful: {
    icon: CheckCircle2,
    className: "bg-emerald-100 text-emerald-700",
    label: "Verified",
  },
  rejected: {
    icon: XCircle,
    className: "bg-red-100 text-red-700",
    label: "Rejected",
  },
  pending: {
    icon: Clock,
    className: "bg-slate-100 text-slate-600",
    label: "Pending",
  },
  draft: {
    icon: Clock,
    className: "bg-slate-100 text-slate-600",
    label: "Draft",
  },
  submitted: {
    icon: Eye,
    className: "bg-blue-100 text-blue-700",
    label: "Submitted",
  },
  under_review: {
    icon: Eye,
    className: "bg-blue-100 text-blue-700",
    label: "Under Review",
  },
  ai_assessed: {
    icon: Sparkles,
    className: "bg-purple-100 text-purple-700",
    label: "AI Assessed",
  },
  disbursed: {
    icon: Landmark,
    className: "bg-teal-100 text-teal-700",
    label: "Disbursed",
  },
  payment_overdue: {
    icon: AlertTriangle,
    className: "bg-amber-100 text-amber-700",
    label: "Overdue",
  },
}

const sizeClasses = {
  sm: "text-xs px-2 py-0.5 gap-1",
  md: "text-sm px-2.5 py-0.5 gap-1.5",
  lg: "text-sm px-3 py-1 gap-1.5",
}

const iconSizeClasses = {
  sm: "h-3 w-3",
  md: "h-3.5 w-3.5",
  lg: "h-4 w-4",
}

export function StatusBadge({ status, size = "md" }: StatusBadgeProps) {
  const config = statusConfig[status]
  const Icon = config.icon

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full font-medium transition-all duration-200",
        sizeClasses[size],
        config.className,
      )}
    >
      <Icon className={cn("shrink-0", iconSizeClasses[size])} />
      {config.label}
    </span>
  )
}
