import { create } from "zustand"
import type { User, Session } from "@supabase/supabase-js"
import type { Profile } from "@/types/database.types"

interface AuthState {
  user: User | null
  profile: Profile | null
  session: Session | null
  loading: boolean
  setSession: (session: Session | null) => void
  setProfile: (profile: Profile | null) => void
  setUser: (user: User | null) => void
  setLoading: (loading: boolean) => void
  logout: () => void
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  profile: null,
  session: null,
  loading: true,
  setSession: (session) => set({ session, user: session?.user ?? null }),
  setProfile: (profile) => set({ profile }),
  setUser: (user) => set({ user }),
  setLoading: (loading) => set({ loading }),
  logout: () =>
    set({ user: null, profile: null, session: null, loading: false }),
}))
