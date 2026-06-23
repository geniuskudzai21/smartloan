import { supabase } from "@/lib/supabase"

export async function uploadStatement(
  userId: string,
  provider: string,
  file: File,
  periodFrom?: string,
  periodTo?: string,
) {
  const timestamp = Date.now()
  const filePath = `mobile-money-statements/${userId}/${timestamp}_${file.name}`

  const { data: uploadData, error: uploadError } = await supabase.storage
    .from("mobile-money-statements")
    .upload(filePath, file)
  if (uploadError) throw uploadError

  const { data, error } = await supabase
    .from("mobile_money_statements")
    .insert({
      user_id: userId,
      provider,
      period_from: periodFrom,
      period_to: periodTo,
      file_name: file.name,
      file_path: uploadData.path,
    })
    .select()
    .single()
  if (error) throw error
  return data
}

export async function getTransactions(userId: string) {
  const { data, error } = await supabase
    .from("mobile_money_transactions")
    .select("*")
    .eq("user_id", userId)
    .order("transaction_date", { ascending: false })
  if (error) throw error
  return data
}

export async function getTransactionSummary(
  userId: string,
  from?: string,
  to?: string,
) {
  const { data, error } = await supabase.rpc("get_transaction_summary", {
    p_user_id: userId,
    p_from: from,
    p_to: to,
  })
  if (error) throw error
  return data
}

export async function getRepaymentSchedule(applicationId: string) {
  const { data, error } = await supabase
    .from("loan_repayments")
    .select("*")
    .eq("application_id", applicationId)
    .order("due_date")
  if (error) throw error
  return data
}

export async function getOverdueRepayments() {
  const { data, error } = await supabase
    .from("loan_repayments")
    .select(
      "*, loan_applications(application_number, profiles(first_name, last_name))",
    )
    .eq("is_overdue", true)
  if (error) throw error
  return data
}
