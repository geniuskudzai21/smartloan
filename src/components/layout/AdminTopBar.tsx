import { useState, useRef, useEffect } from "react"
import { useLocation, useNavigate } from "react-router-dom"
import { Menu, Search, Bell, UserCircle, LogOut, ArrowLeftRight } from "lucide-react"
import { cn } from "@/lib/utils"
import { useAuth } from "@/hooks/useAuth"
import { useNotificationStore } from "@/store/notificationStore"
import { useUIStore } from "@/store/uiStore"

const routeTitles: Record<string, string> = {
  "/admin": "Overview",
  "/admin/applications": "Applications",
  "/admin/kyc": "KYC Review",
  "/admin/loans": "Loan Management",
  "/admin/analytics": "Analytics",
  "/admin/customers": "Customers",
  "/admin/notifications": "Notifications",
  "/admin/audit-log": "Audit Logs",
  "/admin/settings": "Settings",
}

export function AdminTopBar() {
  const location = useLocation()
  const navigate = useNavigate()
  const { profile, logout } = useAuth()
  const unreadCount = useNotificationStore((s) => s.unreadCount)
  const toggleSidebar = useUIStore((s) => s.toggleSidebar)

  const [searchOpen, setSearchOpen] = useState(false)
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  const pageTitle = routeTitles[location.pathname] ?? "Overview"

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setDropdownOpen(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  async function handleLogout() {
    setDropdownOpen(false)
    await logout()
    navigate("/auth")
  }

  const initials = [profile?.first_name, profile?.last_name]
    .filter(Boolean)
    .map((n) => n?.charAt(0).toUpperCase())
    .join("")

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-4 border-b border-border bg-card/80 px-4 backdrop-blur-md sm:px-6">
      <button
        onClick={toggleSidebar}
        className="-ml-1 rounded-lg p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground lg:hidden"
      >
        <Menu className="h-5 w-5" />
      </button>

      <h1 className="text-lg font-semibold text-foreground">{pageTitle}</h1>

      <div className="flex-1" />

      <div
        className={cn(
          "relative transition-all duration-200",
          searchOpen ? "md:w-80 w-full" : "w-9",
        )}
      >
        <button
          onClick={() => setSearchOpen(true)}
          className={cn(
            "flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
            searchOpen && "hidden",
          )}
        >
          <Search className="h-4 w-4" />
        </button>
        <div className={cn("hidden md:block", searchOpen && "!block")}>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search applications, customers..."
            className="h-9 w-full rounded-lg border border-input bg-background pl-9 pr-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
            onBlur={() => setSearchOpen(false)}
            autoFocus={searchOpen}
          />
        </div>
      </div>

      <button
        onClick={() => navigate("/admin/notifications")}
        className="relative rounded-lg p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      >
        <Bell className="h-5 w-5" />
        {unreadCount > 0 && (
          <span className="absolute right-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-destructive text-[9px] font-bold text-destructive-foreground">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      <div ref={dropdownRef} className="relative">
        <button
          onClick={() => setDropdownOpen(!dropdownOpen)}
          className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground transition-shadow hover:ring-2 hover:ring-accent"
        >
          {initials || "A"}
        </button>

        {dropdownOpen && (
          <div className="absolute right-0 top-full mt-2 w-52 animate-scale-in overflow-hidden rounded-xl border border-border bg-card shadow-lg">
            <div className="border-b border-border px-4 py-3">
              <p className="truncate text-sm font-medium text-foreground">
                {profile?.first_name
                  ? `${profile.first_name} ${profile.last_name ?? ""}`
                  : "Admin"}
              </p>
              <p className="truncate text-xs text-muted-foreground">
                {profile?.email ?? ""}
              </p>
            </div>
            <div className="p-1">
              <button
                onClick={() => {
                  setDropdownOpen(false)
                  navigate("/admin/settings")
                }}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-foreground transition-colors hover:bg-muted"
              >
                <UserCircle className="h-4 w-4" />
                Profile
              </button>
              <button
                onClick={() => {
                  setDropdownOpen(false)
                  navigate("/dashboard")
                }}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-foreground transition-colors hover:bg-muted"
              >
                <ArrowLeftRight className="h-4 w-4" />
                Switch to User View
              </button>
              <button
                onClick={handleLogout}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-foreground transition-colors hover:bg-muted hover:text-destructive"
              >
                <LogOut className="h-4 w-4" />
                Logout
              </button>
            </div>
          </div>
        )}
      </div>
    </header>
  )
}
