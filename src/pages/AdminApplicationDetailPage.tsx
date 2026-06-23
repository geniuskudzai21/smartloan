import { useEffect, useState, useCallback } from "react"
import { useParams, Link } from "react-router-dom"
import {
  ChevronRight,
  User,
  Briefcase,
  FileText,
  ShieldCheck,
  Wallet,
  Eye,
} from "lucide-react"
import { supabase } from "@/lib/supabase"
import { formatCurrency } from "@/lib/utils/loanCalculator"
import { StatusBadge } from "@/components/common/StatusBadge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Avatar } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { AIAssessmentCard } from "@/components/admin/AIAssessmentCard"
import { OfficerActionPanel } from "@/components/admin/OfficerActionPanel"
import { DocumentViewer } from "@/components/kyc/DocumentViewer"
import { useAuthStore } from "@/store/authStore"
import { toast } from "@/components/ui/use-toast"
import { cn } from "@/lib/utils"
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts"
import type {
  LoanApplication,
  Profile,
  KYCDocument,
  TransactionSummary,
  RiskLevel,
} from "@/types/database.types"

function maskNationalId(id: string | null): string {
  if (!id) return "—"
  if (id.length <= 4) return "****" + id
  return "****" + id.slice(-4)
}

function formatDate(dateStr: string | null): string {
  if (!dateStr) return "—"
  return new Date(dateStr).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  })
}

function getDtiColor(ratio: number): string {
  if (ratio < 30) return "text-green-600"
  if (ratio <= 50) return "text-amber-600"
  return "text-red-600"
}

function getLtiColor(ratio: number): string {
  if (ratio < 30) return "text-green-600"
  if (ratio <= 50) return "text-amber-600"
  return "text-red-600"
}

function getKycStatusFromDocs(docs: KYCDocument[]): "kyc_successful" | "pending" | "under_review" | "rejected" {
  if (docs.length === 0) return "pending"
  const allApproved = docs.every((d) => d.status === "approved")
  const anyRejected = docs.some((d) => d.status === "rejected")
  if (allApproved) return "kyc_successful"
  if (anyRejected) return "rejected"
  return "under_review"
}

interface MonthlyTotal {
  month: string
  credits: number
}

function aggregateMonthlyCredits(
  transactions: { transaction_date: string; amount: number; transaction_type: string }[],
): MonthlyTotal[] {
  const now = new Date()
  const months: Record<string, number> = {}

  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`
    months[key] = 0
  }

  for (const txn of transactions) {
    if (txn.transaction_type?.toLowerCase() !== "credit" && txn.transaction_type?.toLowerCase() !== "deposit") continue
    const d = new Date(txn.transaction_date)
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`
    if (key in months) {
      months[key] += txn.amount
    }
  }

  return Object.entries(months).map(([month, credits]) => ({
    month: month.slice(5),
    credits: Math.round(credits * 100) / 100,
  }))
}

async function fetchApplication(id: string) {
  const { data, error } = await supabase
    .from("loan_applications")
    .select("*, profiles!loan_applications_applicant_id_fkey(*)")
    .eq("id", id)
    .single()

  if (error) throw error
  return data as LoanApplication & {
    profiles: Profile | null
  }
}

async function fetchKYCDocuments(userId: string) {
  const { data, error } = await supabase
    .from("kyc_documents")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })

  if (error) throw error
  return data as KYCDocument[]
}

async function fetchTransactionSummary(userId: string) {
  const { data, error } = await supabase
    .rpc("get_transaction_summary", { p_user_id: userId })

  if (error) throw error
  return data as TransactionSummary
}

async function fetchTransactions(userId: string) {
  const { data, error } = await supabase
    .from("mobile_money_transactions")
    .select("transaction_date, amount, transaction_type")
    .eq("user_id", userId)
    .order("transaction_date", { ascending: true })

  if (error) throw error
  return data ?? []
}

async function fetchLoanOfficers() {
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .in("role", ["admin", "loan_officer"])

  if (error) throw error
  return (data ?? []) as Profile[]
}

export default function AdminApplicationDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { profile: currentProfile } = useAuthStore()

  const [application, setApplication] = useState<(LoanApplication & { profiles: Profile | null }) | null>(null)
  const [kycDocs, setKycDocs] = useState<KYCDocument[]>([])
  const [transactionSummary, setTransactionSummary] = useState<TransactionSummary | null>(null)
  const [monthlyData, setMonthlyData] = useState<MonthlyTotal[]>([])
  const [officers, setOfficers] = useState<Profile[]>([])

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [aiLoading, setAiLoading] = useState(false)

  const [viewerDoc, setViewerDoc] = useState<KYCDocument | null>(null)
  const [viewerOpen, setViewerOpen] = useState(false)

  const loadData = useCallback(async () => {
    if (!id) return
    setLoading(true)
    setError(null)

    try {
      const app = await fetchApplication(id)
      setApplication(app)

      const applicantId = app.applicant_id

      const [docs, summary, txns, officersList] = await Promise.all([
        fetchKYCDocuments(applicantId),
        fetchTransactionSummary(applicantId).catch(() => null),
        fetchTransactions(applicantId).catch(() => []),
        fetchLoanOfficers(),
      ])

      setKycDocs(docs ?? [])
      setTransactionSummary(summary)
      setMonthlyData(aggregateMonthlyCredits(txns))
      setOfficers(officersList)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load application")
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    loadData()
  }, [loadData])

  const handleRunAssessment = async () => {
    if (!id) return
    setAiLoading(true)
    try {
      const { data, error: fnError } = await supabase.functions.invoke(
        "assess-loan-application",
        { body: { application_id: id } },
      )

      if (fnError) throw fnError

      const result = data as {
        credit_score: number
        risk_level: RiskLevel
        recommendation: "approve" | "reject" | "manual_review"
        explanation: string
      }

      const now = new Date().toISOString()

      const { error: updateError } = await supabase
        .from("loan_applications")
        .update({
          ai_credit_score: result.credit_score,
          ai_risk_level: result.risk_level,
          ai_recommendation: result.recommendation,
          ai_explanation: result.explanation,
          ai_assessed_at: now,
          status: "ai_assessed",
        })
        .eq("id", id)

      if (updateError) throw updateError

      setApplication((prev) =>
        prev
          ? {
              ...prev,
              ai_credit_score: result.credit_score,
              ai_risk_level: result.risk_level,
              ai_recommendation: result.recommendation,
              ai_explanation: result.explanation,
              ai_assessed_at: now,
              status: "ai_assessed",
            }
          : prev,
      )

      toast({
        title: "Assessment complete",
        description: `Credit score: ${result.credit_score}`,
        variant: "success",
      })
    } catch (err) {
      toast({
        title: "Assessment failed",
        description: err instanceof Error ? err.message : "An error occurred",
        variant: "destructive",
      })
    } finally {
      setAiLoading(false)
    }
  }

  const handleStatusUpdate = async (
    status: "approved" | "rejected",
    officerNotes: string,
  ) => {
    if (!id || !currentProfile?.id) return

    const { error: fnError } = await supabase.functions.invoke(
      "update-loan-status",
      {
        body: {
          application_id: id,
          status,
          reviewed_by: currentProfile.id,
          officer_notes: officerNotes,
        },
      },
    )

    if (fnError) throw fnError

    const now = new Date().toISOString()

    setApplication((prev) =>
      prev
        ? {
            ...prev,
            status,
            reviewed_by: currentProfile.id,
            reviewed_at: now,
            officer_notes: officerNotes,
          }
        : prev,
    )
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-4 w-72 animate-pulse rounded bg-muted" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
          <div className="space-y-6 lg:col-span-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="rounded-xl border border-border bg-card p-6 shadow-sm">
                <div className="mb-4 h-5 w-32 animate-pulse rounded bg-muted" />
                <div className="space-y-3">
                  {Array.from({ length: 4 }).map((_, j) => (
                    <div key={j} className="h-4 w-full animate-pulse rounded bg-muted" />
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div className="space-y-6 lg:col-span-2">
            {Array.from({ length: 2 }).map((_, i) => (
              <div key={i} className="rounded-xl border border-border bg-card p-6 shadow-sm">
                <div className="mb-4 h-5 w-32 animate-pulse rounded bg-muted" />
                <div className="space-y-3">
                  {Array.from({ length: 3 }).map((_, j) => (
                    <div key={j} className="h-4 w-full animate-pulse rounded bg-muted" />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  if (error || !application) {
    return (
      <div className="flex flex-col items-center justify-center py-16">
        <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-destructive/10">
          <ShieldCheck className="h-8 w-8 text-destructive" />
        </div>
        <h3 className="mb-1 text-lg font-semibold text-foreground">
          {error ? "Error loading application" : "Application not found"}
        </h3>
        <p className="mb-4 text-sm text-muted-foreground">
          {error ?? "The application you're looking for doesn't exist."}
        </p>
        <Link
          to="/admin/applications"
          className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-light transition-colors"
        >
          Back to Applications
        </Link>
      </div>
    )
  }

  const applicant = application.profiles
  const kycStatus = getKycStatusFromDocs(kycDocs)
  const monthlyIncome = application.monthly_income ?? 0
  const monthlyExpenses = application.monthly_expenses ?? 0
  const existingLoans = application.existing_loans_amount ?? 0
  const totalObligations = monthlyExpenses + existingLoans
  const dtiRatio = monthlyIncome > 0
    ? Math.round((totalObligations / monthlyIncome) * 100)
    : 0
  const ltiRatio = monthlyIncome > 0 && application.loan_amount
    ? Math.round((application.loan_amount / monthlyIncome) * 100)
    : 0

  const assessmentData = application.ai_credit_score != null
    ? {
        ai_credit_score: application.ai_credit_score,
        ai_risk_level: application.ai_risk_level ?? "medium" as RiskLevel,
        ai_recommendation: (application.ai_recommendation ?? "manual_review") as "approve" | "reject" | "manual_review",
        ai_explanation: application.ai_explanation ?? "",
        ai_assessed_at: application.ai_assessed_at ?? "",
      }
    : null

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-sm text-muted-foreground">
        <Link to="/admin" className="hover:text-foreground transition-colors">
          Admin
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <Link
          to="/admin/applications"
          className="hover:text-foreground transition-colors"
        >
          Applications
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="font-medium text-foreground">
          {application.application_number ?? "N/A"}
        </span>
      </nav>

      {/* Two-column layout */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        {/* LEFT PANEL - 3/5 on lg */}
        <div
          className="space-y-6 lg:col-span-3 animate-fade-in-up"
        >
          {/* Section 1: Applicant Info */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <User className="h-4 w-4 text-accent" />
                Applicant Information
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-start gap-4">
                <Avatar
                  src={applicant?.avatar_url}
                  alt={`${applicant?.first_name ?? ""} ${applicant?.last_name ?? ""}`}
                  fallback={`${applicant?.first_name?.[0] ?? "?"}${applicant?.last_name?.[0] ?? ""}`}
                  size={56}
                />
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-lg font-semibold text-foreground">
                      {applicant?.first_name ?? ""} {applicant?.last_name ?? ""}
                    </h3>
                    <StatusBadge status={kycStatus} size="sm" />
                  </div>
                  <p className="mt-0.5 text-sm text-muted-foreground">
                    {applicant?.email ?? "—"}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {applicant?.phone_number ?? "—"}
                  </p>
                </div>
              </div>

              <Separator className="my-4" />

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-medium text-muted-foreground">National ID</p>
                  <p className="text-sm text-foreground">
                    {maskNationalId(applicant?.email ?? null)}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-muted-foreground">Date of Birth</p>
                  <p className="text-sm text-foreground">
                    {formatDate(applicant?.date_of_birth ?? null)}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-muted-foreground">Gender</p>
                  <p className="text-sm capitalize text-foreground">
                    {applicant?.gender ?? "—"}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-muted-foreground">Address</p>
                  <p className="text-sm text-foreground">
                    {[
                      applicant?.address_line1,
                      applicant?.address_line2,
                      applicant?.city,
                      applicant?.country,
                    ]
                      .filter(Boolean)
                      .join(", ") || "—"}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Section 2: Employment & Financial */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Briefcase className="h-4 w-4 text-accent" />
                Employment & Financial
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-medium text-muted-foreground">Employment Type</p>
                  <p className="text-sm capitalize text-foreground">
                    {application.employment_type?.replace(/_/g, " ") ?? "—"}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-muted-foreground">Employer</p>
                  <p className="text-sm text-foreground">
                    {application.employer_name ?? "—"}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-muted-foreground">Job Title</p>
                  <p className="text-sm text-foreground">
                    {application.job_title ?? "—"}
                  </p>
                </div>
              </div>

              <Separator className="my-4" />

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <p className="text-xs font-medium text-muted-foreground">Monthly Income</p>
                  <p className="text-sm font-semibold text-foreground">
                    {formatCurrency(monthlyIncome)}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-muted-foreground">Other Income</p>
                  <p className="text-sm text-foreground">
                    {formatCurrency(application.other_income ?? 0)}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-muted-foreground">Monthly Expenses</p>
                  <p className="text-sm text-foreground">
                    {formatCurrency(monthlyExpenses)}
                  </p>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <p className="text-xs font-medium text-muted-foreground">Existing Loan Obligations</p>
                  <p className="text-sm text-foreground">
                    {formatCurrency(existingLoans)}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-muted-foreground">
                    Debt-to-Income Ratio
                  </p>
                  <p className={cn("text-sm font-semibold", getDtiColor(dtiRatio))}>
                    {dtiRatio}%
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-muted-foreground">
                    Loan-to-Income Ratio
                  </p>
                  <p className={cn("text-sm font-semibold", getLtiColor(ltiRatio))}>
                    {ltiRatio}%
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Section 3: Loan Details */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <FileText className="h-4 w-4 text-accent" />
                Loan Details
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-medium text-muted-foreground">Application Number</p>
                  <p className="text-sm text-foreground">
                    {application.application_number ?? "—"}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-muted-foreground">Submitted Date</p>
                  <p className="text-sm text-foreground">
                    {formatDate(application.submitted_at ?? application.created_at)}
                  </p>
                </div>
              </div>

              <div className="mt-4">
                <p className="text-xs font-medium text-muted-foreground">Loan Amount</p>
                <p className="text-2xl font-bold text-foreground">
                  {formatCurrency(application.loan_amount ?? 0)}
                </p>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-medium text-muted-foreground">Purpose</p>
                  <p className="text-sm capitalize text-foreground">
                    {application.loan_purpose?.replace(/_/g, " ") ?? "—"}
                  </p>
                  {application.loan_purpose_description && (
                    <p className="mt-1 text-xs text-muted-foreground">
                      {application.loan_purpose_description}
                    </p>
                  )}
                </div>
                <div>
                  <p className="text-xs font-medium text-muted-foreground">Repayment Period</p>
                  <p className="text-sm text-foreground">
                    {application.repayment_period_months
                      ? `${application.repayment_period_months} months`
                      : "—"}
                  </p>
                  <p className="text-xs capitalize text-muted-foreground">
                    {application.repayment_frequency?.replace(/_/g, " ") ?? "—"}
                  </p>
                </div>
              </div>

              <Separator className="my-4" />

              <div>
                <p className="text-xs font-medium text-muted-foreground">Collateral</p>
                {application.has_collateral ? (
                  <div className="mt-1 space-y-1">
                    <p className="text-sm font-medium text-foreground">Yes</p>
                    {application.collateral_description && (
                      <p className="text-xs text-muted-foreground">
                        {application.collateral_description}
                      </p>
                    )}
                    {application.collateral_value != null && (
                      <p className="text-sm text-foreground">
                        Value: {formatCurrency(application.collateral_value)}
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="text-sm text-foreground">No</p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Section 4: KYC Documents */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <ShieldCheck className="h-4 w-4 text-accent" />
                KYC Documents
              </CardTitle>
            </CardHeader>
            <CardContent>
              {kycDocs.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No documents uploaded yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {kycDocs.map((doc) => (
                    <div
                      key={doc.id}
                      className="flex items-center justify-between rounded-lg border border-border bg-muted/30 p-3"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-foreground">
                          {doc.document_type.replace(/_/g, " ")}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {doc.file_name}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {formatDate(doc.created_at)}
                        </p>
                      </div>
                      <div className="ml-3 flex items-center gap-2">
                        <StatusBadge status={doc.status === "approved" ? "kyc_successful" : doc.status as "pending" | "under_review" | "rejected"} size="sm" />
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setViewerDoc(doc)
                            setViewerOpen(true)
                          }}
                        >
                          <Eye className="h-3.5 w-3.5" />
                          View
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Section 5: Mobile Money Summary */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Wallet className="h-4 w-4 text-accent" />
                Mobile Money Summary
              </CardTitle>
            </CardHeader>
            <CardContent>
              {transactionSummary ? (
                <>
                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
                    <div>
                      <p className="text-xs font-medium text-muted-foreground">Total Credits</p>
                      <p className="text-sm font-semibold text-green-600">
                        {formatCurrency(transactionSummary.total_credits)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs font-medium text-muted-foreground">Total Debits</p>
                      <p className="text-sm font-semibold text-red-600">
                        {formatCurrency(transactionSummary.total_debits)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs font-medium text-muted-foreground">Net Flow</p>
                      <p
                        className={cn(
                          "text-sm font-semibold",
                          transactionSummary.net_flow >= 0
                            ? "text-green-600"
                            : "text-red-600",
                        )}
                      >
                        {formatCurrency(transactionSummary.net_flow)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs font-medium text-muted-foreground">Avg Monthly</p>
                      <p className="text-sm font-semibold text-foreground">
                        {formatCurrency(transactionSummary.avg_monthly)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs font-medium text-muted-foreground">Transactions</p>
                      <p className="text-sm font-semibold text-foreground">
                        {transactionSummary.txn_count}
                      </p>
                    </div>
                  </div>

                  {monthlyData.length > 0 && (
                    <div className="mt-6">
                      <p className="mb-2 text-xs font-medium text-muted-foreground">
                        Monthly Credits (Last 6 Months)
                      </p>
                      <div className="h-32">
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart data={monthlyData}>
                            <XAxis
                              dataKey="month"
                              axisLine={false}
                              tickLine={false}
                              tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                            />
                            <YAxis
                              hide
                              axisLine={false}
                              tickLine={false}
                            />
                            <Tooltip
                              contentStyle={{
                                background: "hsl(var(--card))",
                                border: "1px solid hsl(var(--border))",
                                borderRadius: "8px",
                                fontSize: 12,
                              }}
                              formatter={(value) => [
                                formatCurrency(Number(value)),
                                "Credits",
                              ]}
                            />
                            <Line
                              type="monotone"
                              dataKey="credits"
                              stroke="hsl(var(--accent))"
                              strokeWidth={2}
                              dot={{ r: 3, fill: "hsl(var(--accent))" }}
                              activeDot={{ r: 5 }}
                            />
                          </LineChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <p className="text-sm text-muted-foreground">
                  No mobile money data available.
                </p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* RIGHT PANEL - 2/5 on lg */}
        <div
          className="space-y-6 lg:col-span-2 animate-fade-in-up animation-delay-150"
        >
          {/* AI Assessment Card */}
          <AIAssessmentCard
            assessment={assessmentData}
            onRunAssessment={handleRunAssessment}
            loading={aiLoading}
          />

          {/* Officer Action Panel */}
          <OfficerActionPanel
            application={application}
            onStatusUpdate={handleStatusUpdate}
            officers={officers}
          />
        </div>
      </div>

      {/* Document Viewer Modal */}
      <DocumentViewer
        open={viewerOpen}
        onClose={() => {
          setViewerOpen(false)
          setViewerDoc(null)
        }}
        document={viewerDoc}
      />
    </div>
  )
}
