import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import {
  FileText,
  Users,
  Clock,
  AlertTriangle,
  Landmark,
  ArrowRight,
  RefreshCw,
  DollarSign,
  ShieldCheck,
  BarChart3,
} from "lucide-react"
import {
  getAdminDashboardStats,
  getRecentApplications,
  getRecentSupportTickets,
  getRecentCustomers,
} from "@/lib/api/admin"
import { formatCurrency } from "@/lib/utils/loanCalculator"
import { PageTransition } from "@/components/common/PageTransition"
import { StatCard } from "@/components/common/StatCard"
import { StatusBadge } from "@/components/common/StatusBadge"
import { DataTable } from "@/components/common/DataTable"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import type { ApplicationSummary, DashboardStats, SupportTicket, Profile } from "@/types/database.types"

interface AdminData {
  stats: DashboardStats | null
  recentApps: ApplicationSummary[]
  recentTickets: SupportTicket[]
  recentCustomers: Profile[]
  loading: boolean
  error: string | null
}

function getTicketVariant(status: SupportTicket["status"]): "default" | "secondary" | "destructive" | "outline" {
  switch (status) {
    case "open": return "destructive"
    case "in_progress": return "default"
    case "resolved": return "secondary"
    case "closed": return "outline"
  }
}

const ticketStatusLabels: Record<SupportTicket["status"], string> = {
  open: "Open",
  in_progress: "In Progress",
  resolved: "Resolved",
  closed: "Closed",
}

export default function AdminDashboardHome() {
  const navigate = useNavigate()
  const [data, setData] = useState<AdminData>({
    stats: null,
    recentApps: [],
    recentTickets: [],
    recentCustomers: [],
    loading: true,
    error: null,
  })

  async function fetchData() {
    setData((prev) => ({ ...prev, loading: true, error: null }))
    try {
      const [stats, recentApps, recentTickets, recentCustomers] = await Promise.all([
        getAdminDashboardStats(),
        getRecentApplications(5),
        getRecentSupportTickets(5),
        getRecentCustomers(5),
      ])
      setData({ stats, recentApps, recentTickets, recentCustomers, loading: false, error: null })
    } catch (err) {
      setData((prev) => ({
        ...prev,
        loading: false,
        error: err instanceof Error ? err.message : "Failed to load dashboard",
      }))
    }
  }

  useEffect(() => {
    fetchData()
  }, [])

  const appColumns = [
    {
      key: "application_number" as keyof ApplicationSummary,
      label: "Application #",
      render: (_val: ApplicationSummary[keyof ApplicationSummary], row: ApplicationSummary) => (
        <span className="font-medium text-foreground">
          {row.application_number ?? `APP-${row.id.slice(0, 8)}`}
        </span>
      ),
    },
    {
      key: "first_name" as keyof ApplicationSummary,
      label: "Applicant",
      render: (_val: ApplicationSummary[keyof ApplicationSummary], row: ApplicationSummary) => (
        <span className="text-foreground">
          {row.first_name ?? ""} {row.last_name ?? ""}
        </span>
      ),
    },
    {
      key: "loan_amount" as keyof ApplicationSummary,
      label: "Amount",
      render: (_val: ApplicationSummary[keyof ApplicationSummary], row: ApplicationSummary) => (
        <span className="font-medium">{formatCurrency(row.loan_amount ?? 0)}</span>
      ),
    },
    {
      key: "status" as keyof ApplicationSummary,
      label: "Status",
      render: (_val: ApplicationSummary[keyof ApplicationSummary], row: ApplicationSummary) => (
        <StatusBadge status={row.status} size="sm" />
      ),
    },
    {
      key: "ai_credit_score" as keyof ApplicationSummary,
      label: "AI Score",
      hideOnMobile: true,
      render: (_val: ApplicationSummary[keyof ApplicationSummary], row: ApplicationSummary) => (
        <span className="text-muted-foreground">
          {row.ai_credit_score !== null ? row.ai_credit_score : "—"}
        </span>
      ),
    },
    {
      key: "id" as keyof ApplicationSummary,
      label: "",
      render: (_val: ApplicationSummary[keyof ApplicationSummary], row: ApplicationSummary) => (
        <Button
          variant="ghost"
          size="sm"
          onClick={(e) => {
            e.stopPropagation()
            navigate(`/admin/applications/${row.id}`)
          }}
        >
          <ArrowRight className="h-4 w-4" />
        </Button>
      ),
    },
  ]

  const ticketColumns = [
    {
      key: "subject" as keyof SupportTicket,
      label: "Subject",
      render: (_val: SupportTicket[keyof SupportTicket], row: SupportTicket) => (
        <span className="font-medium text-foreground">{row.subject}</span>
      ),
    },
    {
      key: "category" as keyof SupportTicket,
      label: "Category",
      className: "capitalize",
    },
    {
      key: "status" as keyof SupportTicket,
      label: "Status",
      render: (_val: SupportTicket[keyof SupportTicket], row: SupportTicket) => (
        <Badge variant={getTicketVariant(row.status)}>
          {ticketStatusLabels[row.status]}
        </Badge>
      ),
    },
    {
      key: "created_at" as keyof SupportTicket,
      label: "Date",
      hideOnMobile: true,
      render: (_val: SupportTicket[keyof SupportTicket], row: SupportTicket) => (
        <span className="text-muted-foreground">
          {new Date(row.created_at).toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
          })}
        </span>
      ),
    },
  ]

  const s = data.stats

  return (
    <PageTransition>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Admin Overview</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Monitor platform activity and manage operations.
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={fetchData} disabled={data.loading}>
            <RefreshCw className={`h-4 w-4 ${data.loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>

        {data.error && (
          <div className="rounded-lg border border-destructive/20 bg-destructive/5 p-4 text-sm text-destructive">
            {data.error}
          </div>
        )}

        {/* Stat Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            title="Total Applications"
            icon={FileText}
            value={s?.total_applications ?? 0}
            color="primary"
            loading={data.loading}
          />
          <StatCard
            title="Pending Review"
            icon={Clock}
            value={s?.pending_review ?? 0}
            color="warning"
            loading={data.loading}
          />
          <StatCard
            title="Active Loans"
            icon={Landmark}
            value={s?.approved ?? 0}
            color="accent"
            loading={data.loading}
          />
          <StatCard
            title="Overdue"
            icon={AlertTriangle}
            value={s?.overdue_count ?? 0}
            color="danger"
            loading={data.loading}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <StatCard
            title="Total Disbursed"
            icon={DollarSign}
            value={formatCurrency(s?.total_disbursed ?? 0)}
            color="success"
            loading={data.loading}
          />
          <StatCard
            title="Approved"
            icon={ShieldCheck}
            value={s?.approved ?? 0}
            color="success"
            loading={data.loading}
          />
          <StatCard
            title="Rejected"
            icon={BarChart3}
            value={s?.rejected ?? 0}
            color="danger"
            loading={data.loading}
          />
        </div>

        {/* Quick Actions */}
        <div className="flex flex-wrap gap-3">
          <Button onClick={() => navigate("/admin/applications")}>
            <FileText className="h-4 w-4" />
            Review Applications
          </Button>
          <Button variant="outline" onClick={() => navigate("/admin/kyc")}>
            <ShieldCheck className="h-4 w-4" />
            Verify KYC
          </Button>
          <Button variant="outline" onClick={() => navigate("/admin/loans")}>
            <Landmark className="h-4 w-4" />
            Manage Loans
          </Button>
          <Button variant="outline" onClick={() => navigate("/admin/customers")}>
            <Users className="h-4 w-4" />
            View Customers
          </Button>
        </div>

        {/* Recent Applications */}
        <div>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-foreground">
              Recent Applications
            </h2>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate("/admin/applications")}
            >
              View All
              <ArrowRight className="ml-1 h-4 w-4" />
            </Button>
          </div>
          <DataTable
            columns={appColumns}
            data={data.recentApps}
            loading={data.loading}
            emptyMessage="No applications received yet."
            keyExtractor={(row) => row.id}
            onRowClick={(row) => navigate(`/admin/applications/${row.id}`)}
          />
        </div>

        {/* Recent Support Tickets */}
        <div>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-foreground">
              Recent Support Tickets
            </h2>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate("/admin/applications")}
            >
              View All
              <ArrowRight className="ml-1 h-4 w-4" />
            </Button>
          </div>
          <DataTable
            columns={ticketColumns}
            data={data.recentTickets}
            loading={data.loading}
            emptyMessage="No support tickets yet."
            keyExtractor={(row) => row.id}
          />
        </div>
      </div>
    </PageTransition>
  )
}
