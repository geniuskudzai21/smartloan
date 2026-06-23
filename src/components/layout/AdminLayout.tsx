import { Outlet } from "react-router-dom"
import { useUIStore } from "@/store/uiStore"
import { AdminSidebar } from "./AdminSidebar"
import { AdminTopBar } from "./AdminTopBar"

export function AdminLayout() {
  const sidebarOpen = useUIStore((s) => s.sidebarOpen)
  const setSidebarOpen = useUIStore((s) => s.setSidebarOpen)

  return (
    <div className="min-h-screen bg-surface">
      <aside className="fixed left-0 top-0 z-40 hidden h-screen w-[260px] lg:block">
        <AdminSidebar />
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={() => setSidebarOpen(false)}
          />
          <div className="absolute left-0 top-0 h-full w-[260px] animate-slide-in-left shadow-xl">
            <AdminSidebar onNavClick={() => setSidebarOpen(false)} />
          </div>
        </div>
      )}

      <div className="flex min-h-screen flex-col lg:ml-[260px]">
        <AdminTopBar />
        <main className="flex-1 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
