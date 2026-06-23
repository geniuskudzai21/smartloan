import { Outlet } from "react-router-dom"
import { useAuth } from "@/hooks/useAuth"
import { useRealtimeNotifications } from "@/hooks/useRealtimeNotifications"
import { useUIStore } from "@/store/uiStore"
import { Sidebar } from "./Sidebar"
import { TopBar } from "./TopBar"
import { MobileBottomNav } from "./MobileBottomNav"

export function DashboardLayout() {
  const { user } = useAuth()
  const sidebarOpen = useUIStore((s) => s.sidebarOpen)
  const setSidebarOpen = useUIStore((s) => s.setSidebarOpen)

  useRealtimeNotifications(user?.id)

  return (
    <div className="min-h-screen bg-surface">
      {/* Desktop sidebar - fixed */}
      <aside className="fixed left-0 top-0 z-40 hidden h-screen w-[260px] border-r border-border lg:block">
        <Sidebar />
      </aside>

      {/* Mobile/tablet sidebar sheet */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={() => setSidebarOpen(false)}
          />
          <div className="absolute left-0 top-0 h-full w-[260px] animate-slide-in-left bg-card shadow-xl">
            <Sidebar onNavClick={() => setSidebarOpen(false)} />
          </div>
        </div>
      )}

      {/* Main content area */}
      <div className="flex min-h-screen flex-col lg:ml-[260px]">
        <TopBar />

        <main className="flex-1 p-4 pb-20 sm:p-6 md:pb-6">
          <Outlet />
        </main>
      </div>

      {/* Mobile bottom navigation */}
      <MobileBottomNav />
    </div>
  )
}
