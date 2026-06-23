import { useState, useEffect, useCallback, useRef } from "react"
import { supabase } from "@/lib/supabase"
import { useAuth } from "./useAuth"
import {
  getTransactions,
  getTransactionSummary,
  uploadStatement,
} from "@/lib/api/transactions"
import type {
  MobileMoneyTransaction,
  TransactionSummary,
} from "@/types/database.types"

export function useTransactions() {
  const { user } = useAuth()
  const [transactions, setTransactions] = useState<MobileMoneyTransaction[]>([])
  const [summary, setSummary] = useState<TransactionSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const fetchedRef = useRef(false)

  const fetchData = useCallback(async () => {
    if (!user) {
      setLoading(false)
      return
    }
    setLoading(true)
    try {
      const [txns, sum] = await Promise.all([
        getTransactions(user.id),
        getTransactionSummary(user.id),
      ])
      setTransactions(txns ?? [])
      if (sum && typeof sum === "object" && "total_credits" in (sum as Record<string, unknown>)) {
        setSummary(sum as TransactionSummary)
      } else {
        setSummary(null)
      }
    } catch {
      setTransactions([])
      setSummary(null)
    } finally {
      setLoading(false)
    }
  }, [user])

  useEffect(() => {
    if (fetchedRef.current) return
    fetchedRef.current = true
    const id = requestAnimationFrame(() => fetchData())
    return () => cancelAnimationFrame(id)
  }, [fetchData])

  const upload = useCallback(
    async (
      provider: string,
      file: File,
      periodFrom?: string,
      periodTo?: string,
    ): Promise<{ success: boolean; error?: string }> => {
      if (!user) return { success: false, error: "Not authenticated" }
      try {
        const stmt = await uploadStatement(
          user.id,
          provider,
          file,
          periodFrom,
          periodTo,
        )
        const { error: fnError } = await supabase.functions.invoke(
          "parse-mobile-money-statement",
          { body: { statement_id: stmt.id } },
        )
        if (fnError) throw fnError
        await fetchData()
        return { success: true }
      } catch (err) {
        const message = err instanceof Error ? err.message : "Upload failed"
        return { success: false, error: message }
      }
    },
    [user, fetchData],
  )

  return { transactions, summary, loading, upload, refetch: fetchData }
}
