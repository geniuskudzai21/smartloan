import { Navigate, Outlet, useLocation } from "react-router-dom"
import { useAuth } from "@/hooks/useAuth"

interface RequireAuthProps {
  role?: "customer" | "staff"
}

export function RequireAuth({ role }: RequireAuthProps) {
  const { session, loading, profile } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface">
        <div className="flex flex-col items-center gap-4">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          <p className="text-sm text-muted-foreground">Loading...</p>
        </div>
      </div>
    )
  }

  if (!session) {
    return <Navigate to="/auth" state={{ from: location }} replace />
  }

  if (role === "staff") {
    const isStaff =
      profile?.role === "admin" || profile?.role === "loan_officer"
    if (profile && !isStaff) {
      return <Navigate to="/dashboard" replace />
    }
  }

  return <Outlet />
}
