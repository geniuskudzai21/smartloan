import { supabase } from "@/lib/supabase"
import type { ApplicationSummary, ApplicationStatus, DashboardStats, Profile, RiskLevel, SupportTicket } from "@/types/database.types"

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
