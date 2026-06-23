import { useState, useEffect, useCallback } from "react"
import { useAuth } from "./useAuth"
import { getOwnDocuments, uploadDocument } from "@/lib/api/kyc"
import type { DocumentType, KYCDocument } from "@/types/database.types"

export function useKYCDocuments() {
  const { user } = useAuth()
  const [documents, setDocuments] = useState<KYCDocument[]>([])
  const [loading, setLoading] = useState(true)

  const fetchDocs = useCallback(async () => {
    if (!user) {
      setLoading(false)
      return
    }
    setLoading(true)
    try {
      const data = await getOwnDocuments(user.id)
      setDocuments(data ?? [])
    } catch {
      setDocuments([])
    } finally {
      setLoading(false)
    }
  }, [user])

  useEffect(() => {
    fetchDocs()
  }, [fetchDocs])

  const upload = useCallback(
    async (documentType: DocumentType, file: File) => {
      if (!user) return
      await uploadDocument(user.id, documentType, file)
      await fetchDocs()
    },
    [user, fetchDocs],
  )

  const getDocStatus = useCallback(
    (docType: DocumentType) => {
      return documents.find((d) => d.document_type === docType) ?? null
    },
    [documents],
  )

  return { documents, loading, upload, getDocStatus, refetch: fetchDocs }
}
