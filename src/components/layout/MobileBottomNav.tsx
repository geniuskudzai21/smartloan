import { Link, useLocation } from "react-router-dom"
import {
  LayoutDashboard,
  FileText,
  ShieldCheck,
  Bell,
  UserCircle,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { useNotificationStore } from "@/store/notificationStore"

const navItems = [
  { icon: LayoutDashboard, label: "Home", path: "/dashboard" },
  { icon: FileText, label: "Apply", path: "/dashboard/apply" },
  { icon: ShieldCheck, label: "KYC", path: "/dashboard/kyc" },
  { icon: Bell, label: "Alerts", path: "/dashboard/notifications", badge: true },
  { icon: UserCircle, label: "Profile", path: "/dashboard/profile" },
]

export function MobileBottomNav() {
  const location = useLocation()
  const unreadCount = useNotificationStore((s) => s.unreadCount)

  function isActive(path: string): boolean {
    if (path === "/dashboard") return location.pathname === "/dashboard"
    return location.pathname.startsWith(path)
  }

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 flex h-16 items-center justify-around border-t border-border bg-card px-2 md:hidden">
      {navItems.map((item) => {
        const active = isActive(item.path)
        const Icon = item.icon
        return (
          <Link
            key={item.path}
            to={item.path}
            className={cn(
              "flex flex-col items-center gap-0.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors duration-200",
              active
                ? "text-accent"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <div className="relative">
              <Icon className="h-5 w-5" />
              {item.badge && unreadCount > 0 && (
                <span className="absolute -right-1.5 -top-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-destructive text-[7px] font-bold text-destructive-foreground">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </div>
            <span>{item.label}</span>
          </Link>
        )
      })}
    </nav>
  )
}
