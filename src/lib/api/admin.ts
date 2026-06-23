import { supabase } from "@/lib/supabase"
import type { ApplicationSummary, ApplicationStatus, DashboardStats, Profile, RiskLevel, SupportTicket, AuditLog } from "@/types/database.types"

export interface AppListFilters {
  search: string
  statuses: ApplicationStatus[]
  riskLevel: RiskLevel | null
  dateFrom: string | null
  dateTo: string | null
  amountMin: number | null
  amountMax: number | null
}

export interface AppListSort {
  field: string
  direction: "asc" | "desc"
}

export interface AppListResponse {
  data: ApplicationSummary[]
  total: number
}

export async function listApplications(
  filters: AppListFilters,
  sort: AppListSort,
  page: number,
  pageSize: number,
): Promise<AppListResponse> {
  let query = supabase
    .from("loan_applications")
    .select(`
      id,
      application_number,
      applicant_id,
      loan_amount,
      loan_purpose,
      status,
      submitted_at,
      ai_credit_score,
      ai_risk_level,
      reviewed_by,
      profiles!loan_applications_applicant_id_fkey(first_name, last_name, email)
    `, { count: "exact" })

  if (filters.search) {
    const term = `%${filters.search}%`
    query = query.ilike("application_number", term)
  }

  if (filters.statuses.length > 0) {
    query = query.in("status", filters.statuses)
  }

  if (filters.riskLevel) {
    query = query.eq("ai_risk_level", filters.riskLevel)
  }

  if (filters.dateFrom) {
    query = query.gte("submitted_at", filters.dateFrom)
  }

  if (filters.dateTo) {
    query = query.lte("submitted_at", filters.dateTo)
  }

  if (filters.amountMin !== null) {
    query = query.gte("loan_amount", filters.amountMin)
  }

  if (filters.amountMax !== null) {
    query = query.lte("loan_amount", filters.amountMax)
  }

  const { data, error, count } = await query
    .order(sort.field, { ascending: sort.direction === "asc", nullsFirst: false })
    .range((page - 1) * pageSize, page * pageSize - 1)

  if (error) throw error

  const mapped: ApplicationSummary[] = (data ?? []).map((r: Record<string, unknown>) => {
    const p = r.profiles as Record<string, unknown> | null
    return {
      id: r.id as string,
      application_number: r.application_number as string | null,
      applicant_id: r.applicant_id as string,
      first_name: (p?.first_name as string) ?? null,
      last_name: (p?.last_name as string) ?? null,
      email: (p?.email as string) ?? null,
      loan_amount: r.loan_amount as number | null,
      loan_purpose: r.loan_purpose as string | null,
      status: r.status as ApplicationStatus,
      submitted_at: r.submitted_at as string | null,
      ai_credit_score: r.ai_credit_score as number | null,
      ai_risk_level: r.ai_risk_level as RiskLevel | null,
      reviewed_by: r.reviewed_by as string | null,
    }
  })

  return { data: mapped, total: count ?? 0 }
}

export async function exportApplications(
  filters: AppListFilters,
  sort: AppListSort,
): Promise<ApplicationSummary[]> {
  let query = supabase
    .from("loan_applications")
    .select(`
      id,
      application_number,
      applicant_id,
      loan_amount,
      loan_purpose,
      status,
      submitted_at,
      ai_credit_score,
      ai_risk_level,
      reviewed_by,
      profiles!loan_applications_applicant_id_fkey(first_name, last_name, email)
    `)

  if (filters.search) {
    const term = `%${filters.search}%`
    query = query.ilike("application_number", term)
  }

  if (filters.statuses.length > 0) {
    query = query.in("status", filters.statuses)
  }

  if (filters.riskLevel) {
    query = query.eq("ai_risk_level", filters.riskLevel)
  }

  if (filters.dateFrom) {
    query = query.gte("submitted_at", filters.dateFrom)
  }

  if (filters.dateTo) {
    query = query.lte("submitted_at", filters.dateTo)
  }

  if (filters.amountMin !== null) {
    query = query.gte("loan_amount", filters.amountMin)
  }

  if (filters.amountMax !== null) {
    query = query.lte("loan_amount", filters.amountMax)
  }

  const { data, error } = await query
    .order(sort.field, { ascending: sort.direction === "asc", nullsFirst: false })

  if (error) throw error

  return (data ?? []).map((r: Record<string, unknown>) => {
    const p = r.profiles as Record<string, unknown> | null
    return {
      id: r.id as string,
      application_number: r.application_number as string | null,
      applicant_id: r.applicant_id as string,
      first_name: (p?.first_name as string) ?? null,
      last_name: (p?.last_name as string) ?? null,
      email: (p?.email as string) ?? null,
      loan_amount: r.loan_amount as number | null,
      loan_purpose: r.loan_purpose as string | null,
      status: r.status as ApplicationStatus,
      submitted_at: r.submitted_at as string | null,
      ai_credit_score: r.ai_credit_score as number | null,
      ai_risk_level: r.ai_risk_level as RiskLevel | null,
      reviewed_by: r.reviewed_by as string | null,
    }
  })
}

export async function getAdminDashboardStats(): Promise<DashboardStats> {
  const { data, error } = await supabase
    .from("v_dashboard_stats")
    .select("*")
    .single()
  if (error) throw error
  return data
}

export async function getRecentApplications(
  limit = 5,
): Promise<ApplicationSummary[]> {
  const { data, error } = await supabase
    .from("v_application_summary")
    .select("*")
    .order("submitted_at", { ascending: false, nullsFirst: false })
    .limit(limit)
  if (error) throw error
  return data
}

export async function getRecentSupportTickets(
  limit = 5,
): Promise<SupportTicket[]> {
  const { data, error } = await supabase
    .from("support_tickets")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit)
  if (error) throw error
  return data
}

export async function getRecentCustomers(limit = 5): Promise<Profile[]> {
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("role", "customer")
    .order("created_at", { ascending: false })
    .limit(limit)
  if (error) throw error
  return data
}

export async function listCustomers() {
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("role", "customer")
    .order("created_at", { ascending: false })
  if (error) throw error
  return data
}

/* ─── Analytics Chart Data ─── */

export interface ApplicationsOverTime {
  date: string
  submitted: number
  approved: number
}

export interface StatusDistribution {
  name: string
  value: number
  color: string
}

export interface LoanAmountDistribution {
  range: string
  count: number
  totalValue: number
}

export interface RiskLevelDistribution {
  name: string
  value: number
  color: string
}

export interface RepaymentPerformance {
  month: string
  onTime: number
  overdue: number
  pending: number
}

export interface CreditScoreDistribution {
  range: string
  count: number
  color: string
}

export async function getApplicationsOverTime(
  from: string,
  to: string,
): Promise<ApplicationsOverTime[]> {
  const { data, error } = await supabase
    .from("loan_applications")
    .select("created_at, status")
    .gte("created_at", from)
    .lte("created_at", to)

  if (error) throw error

  const dateMap = new Map<string, { submitted: number; approved: number }>()
  const start = new Date(from)
  const end = new Date(to)
  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    const key = d.toISOString().slice(0, 10)
    dateMap.set(key, { submitted: 0, approved: 0 })
  }

  for (const row of data ?? []) {
    const key = new Date(row.created_at).toISOString().slice(0, 10)
    const entry = dateMap.get(key)
    if (entry) {
      entry.submitted++
      if (row.status === "approved") entry.approved++
    }
  }

  return Array.from(dateMap.entries()).map(([date, counts]) => ({
    date,
    ...counts,
  }))
}

export async function getStatusDistribution(
  from: string,
  to: string,
): Promise<StatusDistribution[]> {
  const { data, error } = await supabase
    .from("loan_applications")
    .select("status")
    .gte("created_at", from)
    .lte("created_at", to)

  if (error) throw error

  const counts: Record<string, number> = {}
  for (const row of data ?? []) {
    counts[row.status] = (counts[row.status] ?? 0) + 1
  }

  const config: Record<string, { label: string; color: string }> = {
    approved: { label: "Approved", color: "#22c55e" },
    rejected: { label: "Rejected", color: "#ef4444" },
    pending: { label: "Pending", color: "#f59e0b" },
    draft: { label: "Draft", color: "#94a3b8" },
    submitted: { label: "Submitted", color: "#3b82f6" },
    under_review: { label: "Under Review", color: "#6366f1" },
    ai_assessed: { label: "AI Assessed", color: "#a855f7" },
    disbursed: { label: "Disbursed", color: "#14b8a6" },
  }

  return Object.entries(counts).map(([status, value]) => ({
    name: config[status]?.label ?? status,
    value,
    color: config[status]?.color ?? "#94a3b8",
  }))
}

export async function getLoanAmountDistribution(
  from: string,
  to: string,
): Promise<LoanAmountDistribution[]> {
  const { data, error } = await supabase
    .from("loan_applications")
    .select("loan_amount")
    .gte("created_at", from)
    .lte("created_at", to)
    .not("loan_amount", "is", null)

  if (error) throw error

  const ranges = [
    { label: "$0–500", min: 0, max: 500 },
    { label: "$501–1K", min: 501, max: 1000 },
    { label: "$1K–2.5K", min: 1001, max: 2500 },
    { label: "$2.5K–5K", min: 2501, max: 5000 },
    { label: "$5K+", min: 5001, max: Infinity },
  ]

  const result = ranges.map((r) => ({
    range: r.label,
    count: 0,
    totalValue: 0,
  }))

  for (const row of data ?? []) {
    const amt = row.loan_amount as number
    for (let i = 0; i < ranges.length; i++) {
      if (amt >= ranges[i].min && amt <= ranges[i].max) {
        result[i].count++
        result[i].totalValue += amt
        break
      }
    }
  }

  return result
}

export async function getRiskLevelDistribution(
  from: string,
  to: string,
): Promise<RiskLevelDistribution[]> {
  const { data, error } = await supabase
    .from("loan_applications")
    .select("ai_risk_level")
    .gte("created_at", from)
    .lte("created_at", to)
    .not("ai_risk_level", "is", null)

  if (error) throw error

  const counts: Record<string, number> = {}
  for (const row of data ?? []) {
    const level = row.ai_risk_level as string
    counts[level] = (counts[level] ?? 0) + 1
  }

  const config: Record<string, { label: string; color: string }> = {
    low: { label: "Low", color: "#22c55e" },
    medium: { label: "Medium", color: "#f59e0b" },
    high: { label: "High", color: "#ef4444" },
    very_high: { label: "Very High", color: "#b91c1c" },
  }

  return Object.entries(counts).map(([level, value]) => ({
    name: config[level]?.label ?? level,
    value,
    color: config[level]?.color ?? "#94a3b8",
  }))
}

export async function getRepaymentPerformance(
  from: string,
  to: string,
): Promise<RepaymentPerformance[]> {
  const { data, error } = await supabase
    .from("loan_repayments")
    .select("due_date, is_paid, is_overdue")
    .gte("due_date", from)
    .lte("due_date", to)

  if (error) throw error

  const monthMap = new Map<string, { onTime: number; overdue: number; pending: number }>()
  const start = new Date(from)
  const end = new Date(to)
  for (let d = new Date(start); d <= end; d.setMonth(d.getMonth() + 1)) {
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`
    monthMap.set(key, { onTime: 0, overdue: 0, pending: 0 })
  }

  for (const row of data ?? []) {
    const key = new Date(row.due_date).toISOString().slice(0, 7)
    const entry = monthMap.get(key)
    if (!entry) continue

    if (row.is_paid) {
      entry.onTime++
    } else if (row.is_overdue) {
      entry.overdue++
    } else {
      entry.pending++
    }
  }

  return Array.from(monthMap.entries()).map(([month, counts]) => ({
    month,
    ...counts,
  }))
}

export async function getCreditScoreDistribution(
  from: string,
  to: string,
): Promise<CreditScoreDistribution[]> {
  const { data, error } = await supabase
    .from("loan_applications")
    .select("ai_credit_score")
    .gte("created_at", from)
    .lte("created_at", to)
    .not("ai_credit_score", "is", null)

  if (error) throw error

  const ranges = [
    { label: "0–199", min: 0, max: 199, color: "#ef4444" },
    { label: "200–399", min: 200, max: 399, color: "#ef4444" },
    { label: "400–599", min: 400, max: 599, color: "#f59e0b" },
    { label: "600–799", min: 600, max: 799, color: "#3b82f6" },
    { label: "800–1000", min: 800, max: 1000, color: "#22c55e" },
  ]

  const result = ranges.map((r) => ({ range: r.label, count: 0, color: r.color }))
  for (const row of data ?? []) {
    const score = row.ai_credit_score as number
    for (let i = 0; i < ranges.length; i++) {
      if (score >= ranges[i].min && score <= ranges[i].max) {
        result[i].count++
        break
      }
    }
  }

  return result
}

export async function runAIAssessment(applicationId: string) {
  const { data, error } = await supabase.functions.invoke(
    "assess-loan-application",
    { body: { application_id: applicationId } },
  )
  if (error) throw error
  return data as {
    credit_score: number
    risk_level: "low" | "medium" | "high" | "very_high"
    recommendation: "approve" | "reject" | "manual_review"
    explanation: string
  }
}

export async function updateLoanStatus(
  applicationId: string,
  params: {
    status: "approved" | "rejected"
    reviewed_by: string
    officer_notes?: string
  },
) {
  const { data, error } = await supabase.functions.invoke(
    "update-loan-status",
    {
      body: {
        application_id: applicationId,
        ...params,
      },
    },
  )
  if (error) throw error
  return data
}

/* ─── Platform Settings ─── */

export async function getPlatformSetting(key: string): Promise<unknown> {
  const { data, error } = await supabase
    .from("platform_settings")
    .select("value")
    .eq("key", key)
    .single()
  if (error && error.code !== "PGRST116") throw error
  return data?.value ?? null
}

export async function getAllPlatformSettings(): Promise<Record<string, unknown>> {
  const { data, error } = await supabase
    .from("platform_settings")
    .select("*")
  if (error) throw error
  const map: Record<string, unknown> = {}
  for (const row of data ?? []) {
    map[row.key] = row.value
  }
  return map
}

export async function setPlatformSetting(key: string, value: unknown): Promise<void> {
  const { error } = await supabase
    .from("platform_settings")
    .upsert({ key, value }, { onConflict: "key" })
  if (error) throw error
}

/* ─── Staff Management ─── */

export async function listStaffMembers(): Promise<Profile[]> {
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .in("role", ["admin", "loan_officer"])
    .order("created_at", { ascending: false })
  if (error) throw error
  return data ?? []
}

export async function updateStaffRole(userId: string, role: "admin" | "loan_officer"): Promise<void> {
  const { error } = await supabase
    .from("profiles")
    .update({ role })
    .eq("id", userId)
  if (error) throw error
}

export async function toggleStaffActive(userId: string, isActive: boolean): Promise<void> {
  const { error } = await supabase
    .from("profiles")
    .update({ is_active: isActive })
    .eq("id", userId)
  if (error) throw error
}

export async function inviteStaffMember(email: string, role: string): Promise<void> {
  const { error } = await supabase.functions.invoke("invite-staff", {
    body: { email, role },
  })
  if (error) throw error
}

/* ─── Audit Logs ─── */

export interface AuditLogFilters {
  dateFrom: string | null
  dateTo: string | null
  actor: string | null
  action: string | null
}

export async function getAuditLogs(
  filters: AuditLogFilters,
  page: number,
  pageSize = 20,
): Promise<{ data: AuditLog[]; total: number }> {
  let query = supabase
    .from("audit_logs")
    .select("*", { count: "exact" })

  if (filters.dateFrom) {
    query = query.gte("created_at", filters.dateFrom)
  }
  if (filters.dateTo) {
    query = query.lte("created_at", filters.dateTo)
  }
  if (filters.actor) {
    query = query.eq("actor_id", filters.actor)
  }
  if (filters.action) {
    query = query.ilike("action", `%${filters.action}%`)
  }

  const { data, error, count } = await query
    .order("created_at", { ascending: false })
    .range((page - 1) * pageSize, page * pageSize - 1)

  if (error) throw error
  return { data: data ?? [], total: count ?? 0 }
}

export async function getAuditActorOptions(): Promise<{ id: string; name: string }[]> {
  const { data, error } = await supabase
    .from("audit_logs")
    .select("actor_id")
  if (error) throw error

  const uniqueIds = [...new Set((data ?? []).map((r) => r.actor_id))]
  if (uniqueIds.length === 0) return []

  const { data: profiles, error: pErr } = await supabase
    .from("profiles")
    .select("id, first_name, last_name, email")
    .in("id", uniqueIds)
  if (pErr) throw pErr

  return (profiles ?? []).map((p) => ({
    id: p.id,
    name: [p.first_name, p.last_name].filter(Boolean).join(" ") || p.email || p.id,
  }))
}

export async function registerUser(
  email: string,
  password: string,
  firstName: string,
  lastName: string,
) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { first_name: firstName, last_name: lastName },
    },
  })
  if (error) throw error
  return data
}

export async function loginUser(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  })
  if (error) throw error
  return data
}

export async function logoutUser() {
  const { error } = await supabase.auth.signOut()
  if (error) throw error
}

export async function resetPassword(email: string) {
  const { error } = await supabase.auth.resetPasswordForEmail(email)
  if (error) throw error
}
