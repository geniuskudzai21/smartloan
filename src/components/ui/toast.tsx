import * as React from "react"
import { cn } from "@/lib/utils"
import { X, CheckCircle, AlertCircle, AlertTriangle, Info } from "lucide-react"
import type { Toast as ToastType } from "./use-toast"

const iconMap = {
  default: Info,
  success: CheckCircle,
  destructive: AlertCircle,
  warning: AlertTriangle,
}

interface ToastProps {
  toast: ToastType
  onDismiss: () => void
}

const Toast = React.forwardRef<HTMLDivElement, ToastProps>(
  ({ toast: t, onDismiss }, ref) => {
    const Icon = iconMap[t.variant ?? "default"]

    return (
      <div
        ref={ref}
        className={cn(
          "group pointer-events-auto relative flex w-full items-center gap-3 overflow-hidden rounded-lg border p-4 shadow-lg transition-all animate-slide-in-right",
          t.variant === "destructive" &&
            "border-destructive bg-destructive/10 text-destructive",
          t.variant === "success" &&
            "border-success bg-success/10 text-success",
          t.variant === "warning" &&
            "border-warning bg-warning/10 text-warning",
          (!t.variant || t.variant === "default") &&
            "border-border bg-card text-foreground",
        )}
      >
        <Icon className="h-5 w-5 shrink-0" />
        <div className="flex-1">
          {t.title && (
            <p className="text-sm font-semibold">{t.title}</p>
          )}
          {t.description && (
            <p className="text-sm opacity-90">{t.description}</p>
          )}
        </div>
        <button
          onClick={onDismiss}
          className="shrink-0 rounded-md p-1 opacity-0 transition-opacity group-hover:opacity-100 hover:bg-black/5"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    )
  },
)
Toast.displayName = "Toast"

export { Toast }
