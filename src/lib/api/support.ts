import { supabase } from "@/lib/supabase"
import type { SupportTicket, TicketMessage } from "@/types/database.types"

export async function createTicket(
  data: Omit<SupportTicket, "id" | "created_at" | "updated_at">,
): Promise<SupportTicket> {
  const { data: ticket, error } = await supabase
    .from("support_tickets")
    .insert({
      user_id: data.user_id,
      subject: data.subject,
      category: data.category,
      description: data.description,
      attachment_url: data.attachment_url,
      status: "open",
    })
    .select()
    .single()
  if (error) throw error
  return ticket
}

export async function getMyTickets(
  userId: string,
): Promise<SupportTicket[]> {
  const { data, error } = await supabase
    .from("support_tickets")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
  if (error) throw error
  return data ?? []
}

export async function getTicketMessages(
  ticketId: string,
): Promise<TicketMessage[]> {
  const { data, error } = await supabase
    .from("ticket_messages")
    .select("*")
    .eq("ticket_id", ticketId)
    .order("created_at", { ascending: true })
  if (error) throw error
  return data ?? []
}

export async function uploadAttachment(
  userId: string,
  file: File,
): Promise<string> {
  const safeName = file.name.replace(/[^a-zA-Z0-9.-]/g, "_")
  const filePath = `support-attachments/${userId}/${Date.now()}-${safeName}`

  const { error: uploadError } = await supabase.storage
    .from("support-attachments")
    .upload(filePath, file, { upsert: false })
  if (uploadError) throw uploadError

  const {
    data: { publicUrl },
  } = supabase.storage.from("support-attachments").getPublicUrl(filePath)

  return publicUrl
}

export async function addTicketMessage(
  data: Omit<TicketMessage, "id" | "created_at">,
): Promise<TicketMessage> {
  const { data: message, error } = await supabase
    .from("ticket_messages")
    .insert(data)
    .select()
    .single()
  if (error) throw error
  return message
}
