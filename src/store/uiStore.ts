import { create } from "zustand"

interface UIState {
  sidebarOpen: boolean
  activePath: string
  toggleSidebar: () => void
  setSidebarOpen: (open: boolean) => void
  setActivePath: (path: string) => void
}

export const useUIStore = create<UIState>((set) => ({
  sidebarOpen: true,
  activePath: "/dashboard",
  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
  setSidebarOpen: (sidebarOpen) => set({ sidebarOpen }),
  setActivePath: (activePath) => set({ activePath }),
}))
