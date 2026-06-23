import { supabase } from "@/lib/supabase"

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
