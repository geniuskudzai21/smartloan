import { useCallback } from "react"
import { useNavigate } from "react-router-dom"
import { BellDot, BellOff, CheckCheck } from "lucide-react"
import { PageTransition } from "@/components/common/PageTransition"
import { NotificationItem } from "@/components/notifications/NotificationItem"
import { Button } from "@/components/ui/button"
import { useNotifications } from "@/hooks/useNotifications"
import type { Notification } from "@/types/database.types"

const ENTITY_ROUTE_MAP: Record<string, string> = {
  loan_application: "/dashboard/apply",
  kyc: "/dashboard/kyc",
  transaction: "/dashboard/transactions",
}

function getNavigationTarget(notif: Notification): string | null {
  if (notif.related_entity_type && ENTITY_ROUTE_MAP[notif.related_entity_type]) {
    return ENTITY_ROUTE_MAP[notif.related_entity_type]
  }
  return null
}

export default function NotificationsPage() {
  const navigate = useNavigate()
  const { notifications, unreadCount, loading, markAsRead, markAllRead } = useNotifications()

  const handleNotificationClick = useCallback(
    (notif: Notification) => {
      const route = getNavigationTarget(notif)
      if (route) navigate(route)
    },
    [navigate],
  )

  return (
    <PageTransition>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <BellDot className="h-6 w-6 text-accent" />
            <div>
              <h1 className="text-2xl font-bold text-foreground">Notifications</h1>
              {unreadCount > 0 && (
                <p className="text-sm text-muted-foreground">
                  {unreadCount} unread notification{unreadCount !== 1 ? "s" : ""}
                </p>
              )}
            </div>
          </div>
          {unreadCount > 0 && (
            <Button variant="outline" size="sm" onClick={markAllRead}>
              <CheckCheck className="h-4 w-4" />
              Mark all as read
            </Button>
          )}
        </div>

        {/* Loading state */}
        {loading && (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="relative overflow-hidden rounded-xl border border-border bg-card p-4 shadow-sm"
              >
                <div className="flex items-start gap-3">
                  <div className="h-10 w-10 rounded-full bg-slate-200" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 w-1/3 rounded bg-slate-200" />
                    <div className="h-3 w-2/3 rounded bg-slate-200" />
                  </div>
                </div>
                <div className="absolute inset-0 -translate-x-full animate-pulse-shimmer bg-gradient-to-r from-transparent via-white/40 to-transparent bg-[length:200%_100%]" />
              </div>
            ))}
          </div>
        )}

        {/* Empty state */}
        {!loading && notifications.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-muted">
              <BellOff className="h-8 w-8 text-muted-foreground" />
            </div>
            <h3 className="mb-1 text-lg font-semibold text-foreground">No notifications yet</h3>
            <p className="max-w-xs text-sm text-muted-foreground">
              You'll be notified about your loan status, KYC updates, and payments.
            </p>
          </div>
        )}

        {/* Notification list */}
        {!loading && notifications.length > 0 && (
          <div className="space-y-2">
            {notifications.map((notif, i) => (
              <NotificationItem
                key={notif.id}
                notification={notif}
                onMarkRead={markAsRead}
                onClick={handleNotificationClick}
                index={i}
              />
            ))}
          </div>
        )}
      </div>
    </PageTransition>
  )
}
