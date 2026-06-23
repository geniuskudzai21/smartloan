import { useState, useEffect, useCallback, useRef, useMemo } from "react"
import { useSearchParams } from "react-router-dom"
import {
  listApplications,
  exportApplications,
  type AppListFilters,
  type AppListSort,
  type AppListResponse,
} from "@/lib/api/admin"
import type { ApplicationStatus, RiskLevel } from "@/types/database.types"

const DEFAULT_SORT: AppListSort = { field: "submitted_at", direction: "desc" }
const PAGE_SIZE = 15

function parseSortParam(raw: string | null): AppListSort {
  if (!raw) return DEFAULT_SORT
  const parts = raw.split(",")
  const field = parts[0] || DEFAULT_SORT.field
  const direction = parts[1] === "asc" ? "asc" : "desc"
  return { field, direction }
}

function parseFilters(params: URLSearchParams): AppListFilters {
  return {
    search: params.get("search") ?? "",
    statuses: (params.get("statuses") ?? "")
      .split(",")
      .filter(Boolean) as ApplicationStatus[],
    riskLevel: (params.get("risk") ?? null) as RiskLevel | null,
    dateFrom: params.get("dateFrom") ?? null,
    dateTo: params.get("dateTo") ?? null,
    amountMin: params.get("amountMin") ? Number(params.get("amountMin")) : null,
    amountMax: params.get("amountMax") ? Number(params.get("amountMax")) : null,
  }
}

function filtersToParams(filters: AppListFilters): URLSearchParams {
  const p = new URLSearchParams()
  if (filters.search) p.set("search", filters.search)
  if (filters.statuses.length > 0) p.set("statuses", filters.statuses.join(","))
  if (filters.riskLevel) p.set("risk", filters.riskLevel)
  if (filters.dateFrom) p.set("dateFrom", filters.dateFrom)
  if (filters.dateTo) p.set("dateTo", filters.dateTo)
  if (filters.amountMin !== null) p.set("amountMin", String(filters.amountMin))
  if (filters.amountMax !== null) p.set("amountMax", String(filters.amountMax))
  return p
}

function filtersMatch(a: AppListFilters, b: AppListFilters): boolean {
  return (
    a.search === b.search &&
    a.statuses.join(",") === b.statuses.join(",") &&
    a.riskLevel === b.riskLevel &&
    a.dateFrom === b.dateFrom &&
    a.dateTo === b.dateTo &&
    a.amountMin === b.amountMin &&
    a.amountMax === b.amountMax
  )
}

export function useAdminApplications() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [data, setData] = useState<AppListResponse>({ data: [], total: 0 })
  const [loading, setLoading] = useState(true)
  const page = Number(searchParams.get("page") ?? "1")
  const sort = useMemo(() => parseSortParam(searchParams.get("sort")), [searchParams])
  const filters = useMemo(() => parseFilters(searchParams), [searchParams])
  const abortRef = useRef<AbortController | null>(null)

  const fetchData = useCallback(async () => {
    abortRef.current?.abort()
    abortRef.current = new AbortController()
    setLoading(true)
    try {
      const result = await listApplications(filters, sort, page, PAGE_SIZE)
      if (!abortRef.current.signal.aborted) {
        setData(result)
      }
    } catch {
      if (!abortRef.current?.signal.aborted) {
        setData({ data: [], total: 0 })
      }
    } finally {
      if (!abortRef.current?.signal.aborted) {
        setLoading(false)
      }
    }
  }, [filters, sort, page])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const setFilters = useCallback(
    (next: AppListFilters) => {
      const p = filtersToParams(next)
      p.set("sort", `${sort.field},${sort.direction}`)
      p.set("page", "1")
      setSearchParams(p, { replace: true })
    },
    [sort, setSearchParams],
  )

  const setSort = useCallback(
    (field: string) => {
      const p = filtersToParams(filters)
      const dir = sort.field === field && sort.direction === "asc" ? "desc" : "asc"
      p.set("sort", `${field},${dir}`)
      p.set("page", "1")
      setSearchParams(p, { replace: true })
    },
    [filters, sort, setSearchParams],
  )

  const setPage = useCallback(
    (p: number) => {
      const q = filtersToParams(filters)
      q.set("sort", `${sort.field},${sort.direction}`)
      q.set("page", String(p))
      setSearchParams(q, { replace: true })
    },
    [filters, sort, setSearchParams],
  )

  const clearFilters = useCallback(() => {
    const p = new URLSearchParams()
    p.set("sort", `${DEFAULT_SORT.field},${DEFAULT_SORT.direction}`)
    p.set("page", "1")
    setSearchParams(p, { replace: true })
  }, [setSearchParams])

  const hasActiveFilters = !filtersMatch(filters, {
    search: "", statuses: [], riskLevel: null,
    dateFrom: null, dateTo: null, amountMin: null, amountMax: null,
  })

  const handleExport = useCallback(async () => {
    try {
      const all = await exportApplications(filters, sort)
      const rows = all.map((r) => ({
        "App #": r.application_number ?? "",
        "First Name": r.first_name ?? "",
        "Last Name": r.last_name ?? "",
        Email: r.email ?? "",
        Amount: r.loan_amount ?? "",
        Purpose: r.loan_purpose ?? "",
        Status: r.status,
        "AI Score": r.ai_credit_score ?? "",
        "Risk Level": r.ai_risk_level ?? "",
        Submitted: r.submitted_at ?? "",
        "Assigned To": r.reviewed_by ?? "",
      }))
      const header = Object.keys(rows[0])
      const csv = [
        header.join(","),
        ...rows.map((r) =>
          header.map((h) => {
            const v = r[h as keyof typeof r]
            const s = String(v ?? "")
            return s.includes(",") || s.includes('"') ? `"${s.replace(/"/g, '""')}"` : s
          }).join(","),
        ),
      ].join("\n")
      const blob = new Blob([csv], { type: "text/csv" })
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `applications_${new Date().toISOString().slice(0, 10)}.csv`
      a.click()
      URL.revokeObjectURL(url)
    } catch {
      // silent
    }
  }, [filters, sort])

  return {
    data: data.data,
    total: data.total,
    loading,
    page,
    pageSize: PAGE_SIZE,
    sort,
    filters,
    hasActiveFilters,
    setFilters,
    setSort,
    setPage,
    clearFilters,
    handleExport,
    refetch: fetchData,
  }
}
