import { useEffect, useState, useCallback } from "react"
import { useNavigate } from "react-router-dom"
import {
  FileText,
  Landmark,
  Clock,
  ShieldCheck,
  Plus,
  Upload,
  DollarSign,
  ArrowRight,
} from "lucide-react"
import { supabase } from "@/lib/supabase"
import { useAuth } from "@/hooks/useAuth"
import { getOwnApplications } from "@/lib/api/applications"
import { getOwnDocuments } from "@/lib/api/kyc"
import { formatCurrency } from "@/lib/utils/loanCalculator"
import { PageTransition } from "@/components/common/PageTransition"
import { StatCard } from "@/components/common/StatCard"
import { StatusBadge } from "@/components/common/StatusBadge"
import { DataTable } from "@/components/common/DataTable"
import { Button } from "@/components/ui/button"
import type { LoanApplication } from "@/types/database.types"

const REQUIRED_DOC_TYPES = ["national_id", "pay_slip", "utility_bill", "bank_statement", "proof_of_residence"]

interface DashboardData {
  applications: LoanApplication[]
  kycApprovedCount: number
  kycTotalDocs: number
  nextPaymentAmount: number | null
  nextPaymentDate: string | null
  loading: boolean
}

function getKYCSentiment(approvedCount: number, totalRequired: number): "success" | "danger" | "warning" | "primary" {
  if (approvedCount === totalRequired) return "success"
  return approvedCount > 0 ? "warning" : "danger"
}

function getKYCLabel(approvedCount: number, totalRequired: number): string {
  if (approvedCount === totalRequired) return "Verified"
  if (approvedCount === 0) return "Not Started"
  return `${approvedCount}/${totalRequired} Done`
}

function deriveStatusSummary(apps: LoanApplication[]): {
  totalApps: number
  activeLoans: number
} {
  const active = apps.filter(
    (a) => a.status === "approved" || a.status === "disbursed",
  ).length
  return { totalApps: apps.length, activeLoans: active }
}

export default function DashboardHome() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [data, setData] = useState<DashboardData>({
    applications: [],
    kycApprovedCount: 0,
    kycTotalDocs: REQUIRED_DOC_TYPES.length,
    nextPaymentAmount: null,
    nextPaymentDate: null,
    loading: true,
  })

  const fetchData = useCallback(async () => {
    if (!user?.id) return

    try {
      const [apps, kycDocs] = await Promise.all([
        getOwnApplications(user.id),
        getOwnDocuments(user.id),
      ])

      const kycApprovedCount = kycDocs.filter(
        (d) => d.status === "approved",
      ).length

      let nextPaymentAmount: number | null = null
      let nextPaymentDate: string | null = null

      const activeAppIds = apps
        .filter((a) => a.status === "approved" || a.status === "disbursed")
        .map((a) => a.id)

      if (activeAppIds.length > 0) {
        const { data: repayments } = await supabase
          .from("loan_repayments")
          .select("amount_due, due_date")
          .in("application_id", activeAppIds)
          .eq("is_paid", false)
          .order("due_date", { ascending: true })
          .limit(1)

        if (repayments && repayments.length > 0) {
          nextPaymentAmount = repayments[0].amount_due
          nextPaymentDate = repayments[0].due_date
        }
      }

      setData({
        applications: apps,
        kycApprovedCount,
        kycTotalDocs: REQUIRED_DOC_TYPES.length,
        nextPaymentAmount,
        nextPaymentDate,
        loading: false,
      })
    } catch {
      setData((prev) => ({ ...prev, loading: false }))
    }
  }, [user?.id])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const { totalApps, activeLoans } = deriveStatusSummary(data.applications)
  const recentApps = data.applications.slice(0, 5)
  const kycColor = getKYCSentiment(data.kycApprovedCount, data.kycTotalDocs)
  const kycLabel = getKYCLabel(data.kycApprovedCount, data.kycTotalDocs)

  const columns = [
    {
      key: "application_number" as keyof LoanApplication,
      label: "Application #",
      render: (_val: LoanApplication[keyof LoanApplication], row: LoanApplication) => (
        <span className="font-medium text-foreground">
          {row.application_number ?? `APP-${row.id.slice(0, 8)}`}
        </span>
      ),
    },
    {
      key: "loan_amount" as keyof LoanApplication,
      label: "Amount",
      render: (_val: LoanApplication[keyof LoanApplication], row: LoanApplication) => (
        <span className="font-medium">{formatCurrency(row.loan_amount ?? 0)}</span>
      ),
    },
    {
      key: "loan_purpose" as keyof LoanApplication,
      label: "Purpose",
      className: "capitalize",
    },
    {
      key: "status" as keyof LoanApplication,
      label: "Status",
      render: (_val: LoanApplication[keyof LoanApplication], row: LoanApplication) => (
        <StatusBadge status={row.status as Parameters<typeof StatusBadge>[0]["status"]} size="sm" />
      ),
    },
    {
      key: "submitted_at" as keyof LoanApplication,
      label: "Date",
      hideOnMobile: true,
      render: (_val: LoanApplication[keyof LoanApplication], row: LoanApplication) => (
        <span className="text-muted-foreground">
          {row.submitted_at
            ? new Date(row.submitted_at).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
              })
            : "—"}
        </span>
      ),
    },
    {
      key: "id" as keyof LoanApplication,
      label: "",
      render: (_val: LoanApplication[keyof LoanApplication], _row: LoanApplication) => (
        <Button
          variant="ghost"
          size="sm"
          onClick={(e) => {
            e.stopPropagation()
          }}
        >
          <ArrowRight className="h-4 w-4" />
        </Button>
      ),
    },
  ]

  return (
    <PageTransition>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Welcome back! Here's your financial overview.
          </p>
        </div>

        {/* Stat Cards */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          <StatCard
            title="My Applications"
            icon={FileText}
            value={totalApps}
            color="primary"
            loading={data.loading}
          />
          <StatCard
            title="Active Loan"
            icon={Landmark}
            value={activeLoans}
            color="accent"
            loading={data.loading}
          />
          <StatCard
            title="Next Payment"
            icon={Clock}
            value={
              data.nextPaymentAmount !== null
                ? formatCurrency(data.nextPaymentAmount)
                : "$0"
            }
            color="warning"
            loading={data.loading}
          />
          <StatCard
            title="KYC Status"
            icon={ShieldCheck}
            value={kycLabel}
            color={kycColor}
            loading={data.loading}
          />
        </div>

        {/* Quick Actions */}
        <div className="flex flex-wrap gap-3">
          <Button onClick={() => navigate("/dashboard/apply")}>
            <Plus className="h-4 w-4" />
            Apply for Loan
          </Button>
          <Button
            variant="outline"
            onClick={() => navigate("/dashboard/kyc")}
          >
            <Upload className="h-4 w-4" />
            Upload Documents
          </Button>
          <Button
            variant="outline"
            onClick={() => navigate("/dashboard/transactions")}
          >
            <DollarSign className="h-4 w-4" />
            View Repayments
          </Button>
        </div>

        {/* Recent Applications */}
        <div>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-foreground">
              Recent Applications
            </h2>
            {data.applications.length > 5 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate("/dashboard/apply")}
              >
                View All
                <ArrowRight className="ml-1 h-4 w-4" />
              </Button>
            )}
          </div>
          <DataTable
            columns={columns}
            data={recentApps}
            loading={data.loading}
            emptyMessage="No applications yet. Apply for your first loan!"
            keyExtractor={(row) => row.id}
            onRowClick={(row) => console.log("row clicked", row.id)}
          />
        </div>
      </div>
    </PageTransition>
  )
}
