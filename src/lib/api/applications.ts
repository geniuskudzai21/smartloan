import { supabase } from "@/lib/supabase"

export async function createDraft(data: Partial<{ applicant_id: string; [key: string]: unknown }>) {
  const { data: app, error } = await supabase
    .from("loan_applications")
    .insert(data)
    .select()
    .single()
  if (error) throw error
  return app
}

export async function updateDraft(appId: string, fields: Record<string, unknown>) {
  const { data, error } = await supabase
    .from("loan_applications")
    .update(fields)
    .eq("id", appId)
    .eq("status", "draft")
    .select()
    .single()
  if (error) throw error
  return data
}

export async function submitApplication(appId: string) {
  const { data, error } = await supabase
    .from("loan_applications")
    .update({ status: "submitted", submitted_at: new Date().toISOString() })
    .eq("id", appId)
    .select()
    .single()
  if (error) throw error
  return data
}

export async function getOwnApplications(userId: string) {
  const { data, error } = await supabase
    .from("loan_applications")
    .select("*")
    .eq("applicant_id", userId)
    .order("created_at", { ascending: false })
  if (error) throw error
  return data
}

export async function getAllApplications() {
  const { data, error } = await supabase
    .from("v_application_summary")
    .select("*")
    .order("submitted_at", { ascending: false })
  if (error) throw error
  return data
}

export async function getApplication(appId: string) {
  const { data, error } = await supabase
    .from("loan_applications")
    .select("*, profiles(*)")
    .eq("id", appId)
    .single()
  if (error) throw error
  return data
}

export async function reviewApplication(
  appId: string,
  params: {
    status: "approved" | "rejected"
    reviewed_by: string
    officer_notes?: string
  },
) {
  const { data, error } = await supabase
    .from("loan_applications")
    .update({
      status: params.status,
      reviewed_by: params.reviewed_by,
      reviewed_at: new Date().toISOString(),
      officer_notes: params.officer_notes,
    })
    .eq("id", appId)
    .select()
    .single()
  if (error) throw error
  return data
}

export async function getDashboardStats() {
  const { data, error } = await supabase
    .from("v_dashboard_stats")
    .select("*")
    .single()
  if (error) throw error
  return data
}
