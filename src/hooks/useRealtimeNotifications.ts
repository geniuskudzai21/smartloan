import { useEffect } from "react"
import { supabase } from "@/lib/supabase"
import { useNotificationStore } from "@/store/notificationStore"
import type { Notification } from "@/types/database.types"

export function useRealtimeNotifications(userId: string | undefined) {
  const addNotification = useNotificationStore((s) => s.addNotification)

  useEffect(() => {
    if (!userId) return

    const subscription = supabase
      .channel("user-notifications")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          const notif = payload.new as Notification
          addNotification(notif)
        },
      )
      .subscribe()

    return () => {
      supabase.removeChannel(subscription)
    }
  }, [userId, addNotification])
}
