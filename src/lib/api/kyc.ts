import { supabase } from "@/lib/supabase"
import type { DocumentType } from "@/types/database.types"

export async function uploadDocument(
  userId: string,
  documentType: DocumentType,
  file: File,
) {
  const timestamp = Date.now()
  const filePath = `kyc-documents/${userId}/${documentType}/${timestamp}_${file.name}`

  const { data: uploadData, error: uploadError } = await supabase.storage
    .from("kyc-documents")
    .upload(filePath, file, { upsert: false })
  if (uploadError) throw uploadError

  const { data, error } = await supabase
    .from("kyc_documents")
    .insert({
      user_id: userId,
      document_type: documentType,
      file_name: file.name,
      file_path: uploadData.path,
      file_size_bytes: file.size,
      mime_type: file.type,
    })
    .select()
    .single()
  if (error) throw error
  return data
}

export async function getOwnDocuments(userId: string) {
  const { data, error } = await supabase
    .from("kyc_documents")
    .select("*")
    .eq("user_id", userId)
  if (error) throw error
  return data
}

export async function getPendingKYCDocuments() {
  const { data, error } = await supabase
    .from("kyc_documents")
    .select("*, profiles(first_name, last_name, email)")
    .eq("status", "under_review")
  if (error) throw error
  return data
}

export async function approveDocument(docId: string, reviewedBy: string) {
  const { data, error } = await supabase
    .from("kyc_documents")
    .update({
      status: "approved",
      reviewed_by: reviewedBy,
      reviewed_at: new Date().toISOString(),
    })
    .eq("id", docId)
    .select()
    .single()
  if (error) throw error
  return data
}

export async function rejectDocument(
  docId: string,
  reviewedBy: string,
  reason: string,
) {
  const { data, error } = await supabase
    .from("kyc_documents")
    .update({
      status: "rejected",
      rejection_reason: reason,
      reviewed_by: reviewedBy,
      reviewed_at: new Date().toISOString(),
    })
    .eq("id", docId)
    .select()
    .single()
  if (error) throw error
  return data
}

export async function getSignedDocumentUrl(filePath: string) {
  const { data, error } = await supabase.storage
    .from("kyc-documents")
    .createSignedUrl(filePath, 3600)
  if (error) throw error
  return data.signedUrl
}
