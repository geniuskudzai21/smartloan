import { useEffect, useCallback } from "react"
import { supabase } from "@/lib/supabase"
import { useAuthStore } from "@/store/authStore"
import { loginUser, registerUser, logoutUser } from "@/lib/api/admin"
import type { RegisterFormData } from "@/lib/utils/validators"

export function useAuth() {
  const {
    user,
    profile,
    session,
    loading,
    setSession,
    setProfile,
    setLoading,
    logout: storeLogout,
  } = useAuthStore()

  useEffect(() => {
    if (user) {
      supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .single()
        .then(({ data }) => {
          if (data) setProfile(data)
        })
    } else {
      setProfile(null)
    }
  }, [user, setProfile])

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setSession(session)
        if (!session) setLoading(false)
      },
    )

    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      setLoading(false)
    })

    return () => subscription.unsubscribe()
  }, [setSession, setLoading])

  const login = useCallback(
    async (email: string, password: string) => {
      const data = await loginUser(email, password)
      setSession(data.session)
      return data
    },
    [setSession],
  )

  const register = useCallback(
    async (formData: RegisterFormData) => {
      const data = await registerUser(
        formData.email,
        formData.password,
        formData.firstName,
        formData.lastName,
      )
      if (data.user) {
        await supabase
          .from("profiles")
          .update({ phone_number: formData.phoneNumber })
          .eq("id", data.user.id)
      }
      return data
    },
    [],
  )

  const logout = useCallback(async () => {
    await logoutUser()
    storeLogout()
  }, [storeLogout])

  return { user, profile, session, loading, login, register, logout }
}
