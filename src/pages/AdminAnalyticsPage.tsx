import { useEffect, useState, useMemo, useCallback } from "react"
import { BarChart3, Download, RefreshCw } from "lucide-react"
import { supabase } from "@/lib/supabase"
import { PageTransition } from "@/components/common/PageTransition"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Select } from "@/components/ui/select"
import { ApplicationsLineChart } from "@/components/charts/ApplicationsLineChart"
import { ApprovalDonutChart } from "@/components/charts/ApprovalDonutChart"
import { LoanAmountBarChart } from "@/components/charts/LoanAmountBarChart"
import { RiskLevelPieChart } from "@/components/charts/RiskLevelPieChart"
import { RepaymentStackedBar } from "@/components/charts/RepaymentStackedBar"
import { CreditScoreHistogram } from "@/components/charts/CreditScoreHistogram"
import {
  getApplicationsOverTime,
  getStatusDistribution,
  getLoanAmountDistribution,
  getRiskLevelDistribution,
  getRepaymentPerformance,
  getCreditScoreDistribution,
} from "@/lib/api/admin"
import type {
  ApplicationsOverTime,
  StatusDistribution,
  LoanAmountDistribution,
  RiskLevelDistribution,
  RepaymentPerformance,
  CreditScoreDistribution,
} from "@/lib/api/admin"

const RANGE_OPTIONS = [
  { value: "30d", label: "Last 30 Days" },
  { value: "90d", label: "Last 90 Days" },
  { value: "6m", label: "Last 6 Months" },
  { value: "1y", label: "Last 1 Year" },
  { value: "custom", label: "Custom Range" },
]

function getDateRange(preset: string, customFrom?: string, customTo?: string) {
  const now = new Date()
  const to = customTo || now.toISOString()
  let from: string

  switch (preset) {
    case "30d":
      from = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString()
      break
    case "90d":
      from = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000).toISOString()
      break
    case "6m":
      from = new Date(now.setMonth(now.getMonth() - 6)).toISOString()
      break
    case "1y":
      from = new Date(now.setFullYear(now.getFullYear() - 1)).toISOString()
      break
    default:
      from = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString()
  }

  return { from, to }
}

interface AnalyticsData {
  applicationsOverTime: ApplicationsOverTime[]
  statusDistribution: StatusDistribution[]
  loanAmountDistribution: LoanAmountDistribution[]
  riskLevelDistribution: RiskLevelDistribution[]
  repaymentPerformance: RepaymentPerformance[]
  creditScoreDistribution: CreditScoreDistribution[]
}

function downloadCSV(filename: string, headers: string[], rows: string[][]) {
  const csv = [
    headers.join(","),
    ...rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(",")),
  ].join("\n")
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

export default function AdminAnalyticsPage() {
  const [range, setRange] = useState("30d")
  const [customFrom, setCustomFrom] = useState("")
  const [customTo, setCustomTo] = useState("")
  const [data, setData] = useState<AnalyticsData | null>(null)
  const [loading, setLoading] = useState(true)
  const [fading, setFading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const { from, to } = useMemo(
    () => getDateRange(range, customFrom || undefined, customTo || undefined),
    [range, customFrom, customTo],
  )

  const fetchAll = useCallback(async () => {
    setFading(true)
    setError(null)
    try {
      const [
        applicationsOverTime,
        statusDistribution,
        loanAmountDistribution,
        riskLevelDistribution,
        repaymentPerformance,
        creditScoreDistribution,
      ] = await Promise.all([
        getApplicationsOverTime(from, to),
        getStatusDistribution(from, to),
        getLoanAmountDistribution(from, to),
        getRiskLevelDistribution(from, to),
        getRepaymentPerformance(from, to),
        getCreditScoreDistribution(from, to),
      ])
      setData({
        applicationsOverTime,
        statusDistribution,
        loanAmountDistribution,
        riskLevelDistribution,
        repaymentPerformance,
        creditScoreDistribution,
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load analytics")
    } finally {
      setLoading(false)
      setFading(false)
    }
  }, [from, to])

  useEffect(() => {
    setLoading(true)
    fetchAll()
  }, [fetchAll])

  const totalStatus = useMemo(
    () => data?.statusDistribution.reduce((s, d) => s + d.value, 0) ?? 0,
    [data],
  )

  const totalRisk = useMemo(
    () => data?.riskLevelDistribution.reduce((s, d) => s + d.value, 0) ?? 0,
    [data],
  )

  async function exportApplications() {
    const { data: apps } = await supabase
      .from("loan_applications")
      .select("application_number, loan_amount, status, created_at, ai_credit_score, ai_risk_level")
      .gte("created_at", from)
      .lte("created_at", to)
    if (!apps) return
    downloadCSV(
      `applications-${from.slice(0, 10)}-${to.slice(0, 10)}.csv`,
      ["Application #", "Amount", "Status", "Created", "Credit Score", "Risk Level"],
      apps.map((a) => [
        a.application_number ?? "",
        String(a.loan_amount ?? ""),
        a.status,
        new Date(a.created_at).toLocaleDateString(),
        String(a.ai_credit_score ?? ""),
        a.ai_risk_level ?? "",
      ]),
    )
  }

  async function exportRepayments() {
    const { data: reps } = await supabase
      .from("loan_repayments")
      .select("due_date, amount_due, principal, interest, is_paid, is_overdue")
      .gte("due_date", from)
      .lte("due_date", to)
    if (!reps) return
    downloadCSV(
      `repayments-${from.slice(0, 10)}-${to.slice(0, 10)}.csv`,
      ["Due Date", "Amount Due", "Principal", "Interest", "Paid", "Overdue"],
      reps.map((r) => [
        new Date(r.due_date).toLocaleDateString(),
        String(r.amount_due ?? ""),
        String(r.principal ?? ""),
        String(r.interest ?? ""),
        r.is_paid ? "Yes" : "No",
        r.is_overdue ? "Yes" : "No",
      ]),
    )
  }

  async function exportCustomers() {
    const { data: customers } = await supabase
      .from("profiles")
      .select("first_name, last_name, email, phone_number, created_at")
      .eq("role", "customer")
    if (!customers) return
    downloadCSV(
      `customers-${new Date().toISOString().slice(0, 10)}.csv`,
      ["First Name", "Last Name", "Email", "Phone", "Registered"],
      customers.map((c) => [
        c.first_name ?? "",
        c.last_name ?? "",
        c.email ?? "",
        c.phone_number ?? "",
        new Date(c.created_at).toLocaleDateString(),
      ]),
    )
  }

  const charts = [
    { id: "apps-line", component: <ApplicationsLineChart data={data?.applicationsOverTime ?? []} loading={loading} /> },
    { id: "status-donut", component: <ApprovalDonutChart data={data?.statusDistribution ?? []} loading={loading} total={totalStatus} /> },
    { id: "loan-bar", component: <LoanAmountBarChart data={data?.loanAmountDistribution ?? []} loading={loading} /> },
    { id: "risk-pie", component: <RiskLevelPieChart data={data?.riskLevelDistribution ?? []} loading={loading} total={totalRisk} /> },
    { id: "repayment-bar", component: <RepaymentStackedBar data={data?.repaymentPerformance ?? []} loading={loading} /> },
    { id: "credit-bar", component: <CreditScoreHistogram data={data?.creditScoreDistribution ?? []} loading={loading} /> },
  ]

  return (
    <PageTransition>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <BarChart3 className="h-6 w-6 text-primary" />
            <div>
              <h1 className="text-2xl font-bold text-foreground">Analytics</h1>
              <p className="mt-0.5 text-sm text-muted-foreground">
                Visualize platform data and trends.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {range === "custom" && (
              <>
                <input
                  type="date"
                  value={customFrom}
                  onChange={(e) => setCustomFrom(e.target.value)}
                  className="h-9 rounded-lg border border-input bg-background px-3 text-sm"
                />
                <input
                  type="date"
                  value={customTo}
                  onChange={(e) => setCustomTo(e.target.value)}
                  className="h-9 rounded-lg border border-input bg-background px-3 text-sm"
                />
              </>
            )}
            <Select
              options={RANGE_OPTIONS}
              value={range}
              onChange={(e) => setRange(e.target.value)}
            />
            <Button variant="outline" size="sm" onClick={fetchAll} disabled={loading}>
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            </Button>
          </div>
        </div>

        {error && (
          <div className="rounded-lg border border-destructive/20 bg-destructive/5 p-4 text-sm text-destructive">
            {error}
          </div>
        )}

        {/* Charts Grid */}
        <div
          className={`grid grid-cols-1 gap-4 lg:grid-cols-2 transition-opacity duration-300 ${fading ? "opacity-30" : "opacity-100"}`}
        >
          {charts.map((chart, i) => (
            <div
              key={chart.id}
              className="animate-fade-in-up"
              style={{ animationDelay: `${i * 100}ms` }}
            >
              {chart.component}
            </div>
          ))}
        </div>

        {/* Export Reports */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Export Reports</CardTitle>
            <CardDescription>Download data as CSV for external analysis.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-3">
              <Button variant="outline" size="sm" onClick={exportApplications}>
                <Download className="h-4 w-4" />
                Applications
              </Button>
              <Button variant="outline" size="sm" onClick={exportRepayments}>
                <Download className="h-4 w-4" />
                Repayments
              </Button>
              <Button variant="outline" size="sm" onClick={exportCustomers}>
                <Download className="h-4 w-4" />
                Customers
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </PageTransition>
  )
}
