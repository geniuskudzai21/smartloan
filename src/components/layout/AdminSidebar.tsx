import { useState, useEffect } from "react"
import { Link, useLocation, useNavigate } from "react-router-dom"
import {
  LayoutDashboard,
  FileText,
  ShieldCheck,
  Landmark,
  BarChart3,
  Users,
  Bell,
  ScrollText,
  Settings2,
  LogOut,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { useAuth } from "@/hooks/useAuth"
import { useNotificationStore } from "@/store/notificationStore"

interface AdminNavItem {
  icon: typeof LayoutDashboard
  label: string
  path: string
  badge?: boolean
}

const navItems: AdminNavItem[] = [
  { icon: LayoutDashboard, label: "Overview", path: "/admin" },
  { icon: FileText, label: "Applications", path: "/admin/applications", badge: true },
  { icon: ShieldCheck, label: "KYC Review", path: "/admin/kyc", badge: true },
  { icon: Landmark, label: "Loan Management", path: "/admin/loans" },
  { icon: BarChart3, label: "Analytics", path: "/admin/analytics" },
  { icon: Users, label: "Customers", path: "/admin/customers" },
  { icon: Bell, label: "Notifications", path: "/admin/notifications", badge: true },
  { icon: ScrollText, label: "Audit Logs", path: "/admin/audit-log" },
  { icon: Settings2, label: "Settings", path: "/admin/settings" },
]

interface AdminSidebarProps {
  onNavClick?: () => void
}

export function AdminSidebar({ onNavClick }: AdminSidebarProps) {
  const location = useLocation()
  const navigate = useNavigate()
  const { profile, logout } = useAuth()
  const unreadCount = useNotificationStore((s) => s.unreadCount)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  function isActive(path: string): boolean {
    if (path === "/admin") return location.pathname === "/admin"
    return location.pathname.startsWith(path)
  }

  async function handleLogout() {
    await logout()
    navigate("/auth")
  }

  const initials = [profile?.first_name, profile?.last_name]
    .filter(Boolean)
    .map((n) => n?.charAt(0).toUpperCase())
    .join("")

  const roleLabel = profile?.role === "admin" ? "Admin" : "Officer"

  return (
    <aside className="flex h-full flex-col bg-primary">
      <div className="flex h-16 items-center gap-3 border-b border-white/10 px-6">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10">
          <Landmark className="h-5 w-5 text-white" />
        </div>
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-lg font-bold text-white whitespace-nowrap">
            AI Smart Banking
          </span>
          <span className="inline-flex items-center rounded-full bg-accent px-2 py-0.5 text-[10px] font-semibold text-accent-foreground whitespace-nowrap">
            Admin
          </span>
        </div>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {navItems.map((item, index) => {
          const active = isActive(item.path)
          const Icon = item.icon
          return (
            <Link
              key={item.path}
              to={item.path}
              onClick={onNavClick}
              style={{
                animationDelay: `${index * 60}ms`,
                animationFillMode: "forwards",
              }}
              className={cn(
                "sidebar-item flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200 ease-in-out opacity-0",
                mounted && "animate-fade-in-up",
                active
                  ? "border-l-[3px] border-l-accent bg-white/10 text-white"
                  : "border-l-[3px] border-l-transparent text-white/70 hover:bg-white/5 hover:text-white",
              )}
            >
              <Icon
                className={cn(
                  "h-5 w-5 shrink-0 transition-colors",
                  active
                    ? "text-accent"
                    : "text-white/70 group-hover:text-white",
                )}
              />
              <span className="flex-1">{item.label}</span>
              {item.badge && item.path === "/admin/notifications" && unreadCount > 0 && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1.5 text-[10px] font-bold text-destructive-foreground">
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              )}
              {item.badge && item.path !== "/admin/notifications" && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-accent/20 px-1.5 text-[10px] font-bold text-accent">
                  0
                </span>
              )}
            </Link>
          )
        })}
      </nav>

      <div className="border-t border-white/10 p-4">
        <div className="mb-3 flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-white/20 text-xs font-bold text-white">
            {initials || "A"}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-white">
              {profile?.first_name
                ? `${profile.first_name} ${profile.last_name ?? ""}`
                : "Admin"}
            </p>
            <div className="flex items-center gap-2">
              <p className="truncate text-xs text-white/60">
                {profile?.email ?? ""}
              </p>
              <span className="inline-flex items-center rounded-full bg-accent/20 px-1.5 py-0.5 text-[10px] font-medium text-accent whitespace-nowrap">
                {roleLabel}
              </span>
            </div>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-white/70 transition-all duration-200 hover:bg-white/5 hover:text-red-400"
        >
          <LogOut className="h-5 w-5" />
          <span>Logout</span>
        </button>
      </div>
    </aside>
  )
}
