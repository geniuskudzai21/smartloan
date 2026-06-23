import { supabase } from "@/lib/supabase"
import type { Profile } from "@/types/database.types"

export async function getProfile(userId: string): Promise<Profile> {
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .single()
  if (error) throw error
  return data
}

export async function updateProfile(
  userId: string,
  dataToUpdate: Partial<Profile>,
): Promise<void> {
  const { error } = await supabase
    .from("profiles")
    .update({ ...dataToUpdate, updated_at: new Date().toISOString() })
    .eq("id", userId)
  if (error) throw error
}

export async function uploadAvatar(userId: string, file: File): Promise<string> {
  const ext = file.name.split(".").pop()
  const filePath = `profile-avatars/${userId}/avatar.${ext}`

  const { error: uploadError } = await supabase.storage
    .from("profile-avatars")
    .upload(filePath, file, { upsert: true })
  if (uploadError) throw uploadError

  const {
    data: { publicUrl },
  } = supabase.storage.from("profile-avatars").getPublicUrl(filePath)

  await updateProfile(userId, { avatar_url: publicUrl })
  return publicUrl
}

export async function deleteUserAccount(userId: string): Promise<void> {
  const { error } = await supabase.functions.invoke("delete-user", {
    body: { user_id: userId },
  })
  if (error) throw error
}
