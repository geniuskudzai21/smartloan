import { Link, useLocation, useNavigate } from "react-router-dom"
import {
  LayoutDashboard,
  FileText,
  ShieldCheck,
  Smartphone,
  Bell,
  UserCircle,
  LifeBuoy,
  LogOut,
  Landmark,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { useAuth } from "@/hooks/useAuth"
import { useNotificationStore } from "@/store/notificationStore"

interface NavItem {
  icon: typeof LayoutDashboard
  label: string
  path: string
  badge?: boolean
}

const navItems: NavItem[] = [
  { icon: LayoutDashboard, label: "Dashboard", path: "/dashboard" },
  { icon: FileText, label: "Apply for Loan", path: "/dashboard/apply" },
  { icon: ShieldCheck, label: "KYC Documents", path: "/dashboard/kyc" },
  { icon: Smartphone, label: "Transactions", path: "/dashboard/transactions" },
  { icon: Bell, label: "Notifications", path: "/dashboard/notifications", badge: true },
  { icon: UserCircle, label: "Profile", path: "/dashboard/profile" },
  { icon: LifeBuoy, label: "Support", path: "/dashboard/support" },
]

interface SidebarProps {
  onNavClick?: () => void
}

export function Sidebar({ onNavClick }: SidebarProps) {
  const location = useLocation()
  const navigate = useNavigate()
  const { profile, logout } = useAuth()
  const unreadCount = useNotificationStore((s) => s.unreadCount)

  function isActive(path: string): boolean {
    if (path === "/dashboard") return location.pathname === "/dashboard"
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

  return (
    <aside className="flex h-full flex-col bg-card">
      {/* Logo */}
      <div className="flex h-16 items-center gap-3 border-b border-border px-6">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary shadow-sm">
          <Landmark className="h-5 w-5 text-primary-foreground" />
        </div>
        <span className="text-lg font-bold text-foreground">AI Smart Banking</span>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {navItems.map((item) => {
          const active = isActive(item.path)
          const Icon = item.icon
          return (
            <Link
              key={item.path}
              to={item.path}
              onClick={onNavClick}
              className={cn(
                "group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200 ease-in-out",
                active
                  ? "border-l-[3px] border-l-accent bg-accent-soft text-accent"
                  : "border-l-[3px] border-l-transparent text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              <Icon
                className={cn(
                  "h-5 w-5 shrink-0 transition-colors",
                  active ? "text-accent" : "text-muted-foreground group-hover:text-foreground",
                )}
              />
              <span className="flex-1">{item.label}</span>
              {item.badge && unreadCount > 0 && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1.5 text-[10px] font-bold text-destructive-foreground">
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              )}
            </Link>
          )
        })}
      </nav>

      {/* User footer */}
      <div className="border-t border-border p-4">
        <div className="mb-3 flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
            {initials || "U"}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-foreground">
              {profile?.first_name
                ? `${profile.first_name} ${profile.last_name ?? ""}`
                : "User"}
            </p>
            <p className="truncate text-xs text-muted-foreground">
              {profile?.email ?? ""}
            </p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-all duration-200 hover:bg-muted hover:text-destructive"
        >
          <LogOut className="h-5 w-5" />
          <span>Logout</span>
        </button>
      </div>
    </aside>
  )
}
