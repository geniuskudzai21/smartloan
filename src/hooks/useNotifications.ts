import { useEffect, useCallback, useState } from "react"
import { getOwnNotifications, markAsRead as apiMarkAsRead, markAllRead as apiMarkAllRead } from "@/lib/api/notifications"
import { useAuth } from "@/hooks/useAuth"
import { useNotificationStore } from "@/store/notificationStore"

export function useNotifications() {
  const { user } = useAuth()
  const [loading, setLoading] = useState(true)
  const { notifications, unreadCount, setNotifications, markAsRead: storeMarkAsRead, markAllRead: storeMarkAllRead } = useNotificationStore()

  useEffect(() => {
    if (!user?.id) return
    setLoading(true)
    getOwnNotifications(user.id).then((data) => {
      setNotifications(data)
      setLoading(false)
    })
  }, [user?.id, setNotifications])

  const markAsRead = useCallback(
    async (id: string) => {
      storeMarkAsRead(id)
      try {
        await apiMarkAsRead(id)
      } catch {
        // silent — optimistic update already applied
      }
    },
    [storeMarkAsRead],
  )

  const markAllRead = useCallback(async () => {
    if (!user?.id) return
    storeMarkAllRead()
    try {
      await apiMarkAllRead(user.id)
    } catch {
      // silent
    }
  }, [user?.id, storeMarkAllRead])

  return { notifications, unreadCount, loading, markAsRead, markAllRead }
}
