import { Routes, Route } from "react-router-dom"
import LandingPage from "@/pages/LandingPage"
import AuthPage from "@/pages/AuthPage"
import DashboardHome from "@/pages/DashboardHome"
import AdminDashboardHome from "@/pages/AdminDashboardHome"
import AdminApplicationsPage from "@/pages/AdminApplicationsPage"
import AdminApplicationDetailPage from "@/pages/AdminApplicationDetailPage"
import AdminKYCReviewPage from "@/pages/AdminKYCReviewPage"
import LoanApplicationPage from "@/pages/LoanApplicationPage"
import KYCUploadPage from "@/pages/KYCUploadPage"
import MobileMoneyPage from "@/pages/MobileMoneyPage"
import NotificationsPage from "@/pages/NotificationsPage"
import ProfilePage from "@/pages/ProfilePage"
import SupportPage from "@/pages/SupportPage"
import { RequireAuth } from "@/components/auth/RequireAuth"
import { DashboardLayout } from "@/components/layout/DashboardLayout"
import { AdminLayout } from "@/components/layout/AdminLayout"
import { Toaster } from "@/components/ui/toaster"

function App() {
  return (
    <>
      <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/auth" element={<AuthPage />} />

      <Route element={<RequireAuth />}>
        <Route element={<DashboardLayout />}>
          <Route path="/dashboard" element={<DashboardHome />} />
          <Route path="/dashboard/apply" element={<LoanApplicationPage />} />
          <Route path="/dashboard/kyc" element={<KYCUploadPage />} />
          <Route path="/dashboard/transactions" element={<MobileMoneyPage />} />
          <Route path="/dashboard/notifications" element={<NotificationsPage />} />
          <Route path="/dashboard/profile" element={<ProfilePage />} />
          <Route path="/dashboard/support" element={<SupportPage />} />
        </Route>
      </Route>

      <Route element={<RequireAuth role="staff" />}>
        <Route element={<AdminLayout />}>
          <Route path="/admin" element={<AdminDashboardHome />} />
          <Route path="/admin/applications" element={<AdminApplicationsPage />} />
          <Route path="/admin/applications/:id" element={<AdminApplicationDetailPage />} />
          <Route path="/admin/kyc" element={<AdminKYCReviewPage />} />
          <Route path="/admin/loans" element={<div className="p-8 text-lg font-semibold text-foreground">Loan Management coming soon</div>} />
          <Route path="/admin/analytics" element={<div className="p-8 text-lg font-semibold text-foreground">Analytics coming soon</div>} />
          <Route path="/admin/customers" element={<div className="p-8 text-lg font-semibold text-foreground">Customers coming soon</div>} />
          <Route path="/admin/notifications" element={<div className="p-8 text-lg font-semibold text-foreground">Notifications coming soon</div>} />
          <Route path="/admin/audit-log" element={<div className="p-8 text-lg font-semibold text-foreground">Audit Log coming soon</div>} />
          <Route path="/admin/settings" element={<div className="p-8 text-lg font-semibold text-foreground">Settings coming soon</div>} />
        </Route>
      </Route>
    </Routes>
      <Toaster />
    </>
  )
}

export default App
