import { useCallback, useMemo, useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import {
  Search,
  ChevronUp,
  ChevronDown,
  ChevronsUpDown,
  Eye,
  Download,
  FileSearch,
  RotateCcw,
  X,
} from "lucide-react"
import { useAdminApplications } from "@/hooks/useAdminApplications"
import { PageTransition } from "@/components/common/PageTransition"
import { StatusBadge } from "@/components/common/StatusBadge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { formatCurrency } from "@/lib/utils/loanCalculator"
import { cn } from "@/lib/utils"
import type {
  ApplicationStatus,
  RiskLevel,
} from "@/types/database.types"

const STATUS_OPTIONS: { value: ApplicationStatus; label: string }[] = [
  { value: "draft", label: "Draft" },
  { value: "submitted", label: "Submitted" },
  { value: "under_review", label: "Under Review" },
  { value: "ai_assessed", label: "AI Assessed" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
  { value: "disbursed", label: "Disbursed" },
]

const RISK_OPTIONS = [
  { value: "", label: "All Risk Levels" },
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
  { value: "very_high", label: "Very High" },
]

const SORTABLE_COLUMNS = [
  { key: "application_number", label: "App #" },
  { key: "first_name", label: "Applicant" },
  { key: "loan_amount", label: "Amount" },
  { key: "loan_purpose", label: "Purpose" },
  { key: "ai_credit_score", label: "AI Score" },
  { key: "ai_risk_level", label: "Risk" },
  { key: "status", label: "Status" },
  { key: "submitted_at", label: "Submitted" },
] as const

function getScoreColor(score: number | null): string {
  if (score === null) return "bg-slate-100 text-slate-600"
  if (score >= 700) return "bg-green-100 text-green-700"
  if (score >= 500) return "bg-amber-100 text-amber-700"
  return "bg-red-100 text-red-700"
}

function getRiskBadgeClass(risk: RiskLevel | null): string {
  switch (risk) {
    case "low": return "bg-green-100 text-green-700"
    case "medium": return "bg-amber-100 text-amber-700"
    case "high": return "bg-red-100 text-red-700"
    case "very_high": return "bg-red-100 text-red-700 ring-2 ring-red-400/50 animate-pulse-ring"
    default: return "bg-slate-100 text-slate-600"
  }
}

function formatDate(dateStr: string | null): string {
  if (!dateStr) return "—"
  return new Date(dateStr).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  })
}

export default function AdminApplicationsPage() {
  const navigate = useNavigate()
  const {
    data: apps,
    total,
    loading,
    page,
    pageSize,
    sort,
    filters,
    hasActiveFilters,
    setFilters,
    setSort,
    setPage,
    clearFilters,
    handleExport,
  } = useAdminApplications()

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [searchInput, setSearchInput] = useState(filters.search)

  useEffect(() => {
    setSearchInput(filters.search)
  }, [filters.search])

  useEffect(() => {
    setSelectedIds(new Set())
  }, [apps])

  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  const startItem = total === 0 ? 0 : (page - 1) * pageSize + 1
  const endItem = Math.min(page * pageSize, total)

  const allSelected = apps.length > 0 && apps.every((a) => selectedIds.has(a.id))

  const toggleAll = useCallback(() => {
    if (allSelected) {
      setSelectedIds(new Set())
    } else {
      setSelectedIds(new Set(apps.map((a) => a.id)))
    }
  }, [allSelected, apps])

  const toggleOne = useCallback((id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }, [])

  const handleSearch = useCallback(() => {
    setFilters({ ...filters, search: searchInput })
  }, [filters, searchInput, setFilters])

  const handleSearchKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === "Enter") handleSearch()
    },
    [handleSearch],
  )

  const handleStatusToggle = useCallback(
    (status: ApplicationStatus) => {
      const next = filters.statuses.includes(status)
        ? filters.statuses.filter((s) => s !== status)
        : [...filters.statuses, status]
      setFilters({ ...filters, statuses: next })
    },
    [filters, setFilters],
  )

  const sortIcon = (field: string) => {
    if (sort.field !== field) return <ChevronsUpDown className="h-3.5 w-3.5 opacity-40" />
    return sort.direction === "asc"
      ? <ChevronUp className="h-3.5 w-3.5" />
      : <ChevronDown className="h-3.5 w-3.5" />
  }

  const pageNumbers = useMemo(() => {
    const pages: (number | "ellipsis")[] = []
    const delta = 2
    const left = Math.max(2, page - delta)
    const right = Math.min(totalPages - 1, page + delta)

    pages.push(1)
    if (left > 2) pages.push("ellipsis")
    for (let i = left; i <= right; i++) pages.push(i)
    if (right < totalPages - 1) pages.push("ellipsis")
    if (totalPages > 1) pages.push(totalPages)

    return pages
  }, [page, totalPages])

  return (
    <PageTransition>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Applications</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Review and manage loan applications.
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={handleExport}>
            <Download className="h-4 w-4" />
            Export CSV
          </Button>
        </div>

        {/* Filter Bar */}
        <div
          key={`filters-${loading ? "loading" : "loaded"}`}
          className="animate-fade-in rounded-xl border border-border bg-card p-4 shadow-sm"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search app #..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                onKeyDown={handleSearchKeyDown}
                onBlur={handleSearch}
                className="pl-8"
              />
            </div>

            {/* Status Multi-Select */}
            <div className="relative">
              <Select
                value=""
                placeholder="Status"
                onChange={(e) => {
                  if (e.target.value) {
                    handleStatusToggle(e.target.value as ApplicationStatus)
                  }
                }}
                options={[
                  { value: "", label: "Filter by Status" },
                  ...STATUS_OPTIONS,
                ]}
              />
              {filters.statuses.length > 0 && (
                <div className="mt-1 flex flex-wrap gap-1">
                  {filters.statuses.map((s) => (
                    <span
                      key={s}
                      className="inline-flex items-center gap-1 rounded-md bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary"
                    >
                      {STATUS_OPTIONS.find((o) => o.value === s)?.label ?? s}
                      <button onClick={() => handleStatusToggle(s)} className="hover:text-destructive">
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Risk Level */}
            <Select
              value={filters.riskLevel ?? ""}
              placeholder="All Risk Levels"
              onChange={(e) =>
                setFilters({
                  ...filters,
                  riskLevel: (e.target.value || null) as RiskLevel | null,
                })
              }
              options={RISK_OPTIONS}
            />

            {/* Date From */}
            <div>
              <p className="mb-1 text-xs font-medium text-muted-foreground">Submitted From</p>
              <Input
                type="date"
                value={filters.dateFrom ?? ""}
                onChange={(e) =>
                  setFilters({ ...filters, dateFrom: e.target.value || null })
                }
              />
            </div>

            {/* Date To */}
            <div>
              <p className="mb-1 text-xs font-medium text-muted-foreground">Submitted To</p>
              <Input
                type="date"
                value={filters.dateTo ?? ""}
                onChange={(e) =>
                  setFilters({ ...filters, dateTo: e.target.value || null })
                }
              />
            </div>

            {/* Amount Range */}
            <div className="flex items-center gap-2">
              <Input
                type="number"
                placeholder="Min $"
                value={filters.amountMin ?? ""}
                onChange={(e) =>
                  setFilters({
                    ...filters,
                    amountMin: e.target.value ? Number(e.target.value) : null,
                  })
                }
              />
              <span className="text-muted-foreground">→</span>
              <Input
                type="number"
                placeholder="Max $"
                value={filters.amountMax ?? ""}
                onChange={(e) =>
                  setFilters({
                    ...filters,
                    amountMax: e.target.value ? Number(e.target.value) : null,
                  })
                }
              />
            </div>
          </div>

          {/* Clear Filters */}
          {hasActiveFilters && (
            <button
              onClick={clearFilters}
              className="mt-3 flex items-center gap-1 text-xs font-medium text-primary hover:text-primary/80 transition-colors"
            >
              <RotateCcw className="h-3 w-3" />
              Clear Filters
            </button>
          )}
        </div>

        {/* Bulk Actions Bar */}
        {selectedIds.size > 0 && (
          <div className="animate-slide-down rounded-xl border border-accent/30 bg-accent/5 px-4 py-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-sm font-medium text-foreground">
                {selectedIds.size} application{selectedIds.size > 1 ? "s" : ""} selected
              </span>
              <div className="flex items-center gap-3">
                <Select
                  value=""
                  placeholder="Assign to Officer"
                  options={[{ value: "assign", label: "Assign to Officer" }]}
                  onChange={() => {
                    // placeholder for future assign functionality
                  }}
                  className="w-44"
                />
                <Button variant="secondary" size="sm" onClick={handleExport}>
                  <Download className="h-4 w-4" />
                  Export Selected
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Table */}
        <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
          {loading ? (
            <div className="space-y-0">
              <div className="flex items-center gap-4 border-b border-border px-4 py-3">
                <div className="h-4 w-4 rounded bg-slate-200 animate-pulse" />
                {SORTABLE_COLUMNS.map((col) => (
                  <div key={col.key} className="h-3 flex-1 rounded bg-slate-200 animate-pulse" />
                ))}
                <div className="h-3 w-16 rounded bg-slate-200 animate-pulse" />
              </div>
              {Array.from({ length: 8 }).map((_, i) => (
                <div
                  key={i}
                  className="flex items-center gap-4 border-b border-border px-4 py-4 last:border-0"
                >
                  <div className="h-4 w-4 rounded bg-slate-100 animate-pulse" />
                  {Array.from({ length: SORTABLE_COLUMNS.length }).map((_, j) => (
                    <div key={j} className="h-4 flex-1 rounded bg-slate-100 animate-pulse" />
                  ))}
                  <div className="h-8 w-16 rounded bg-slate-100 animate-pulse" />
                </div>
              ))}
            </div>
          ) : apps.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16">
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-muted">
                <FileSearch className="h-8 w-8 text-muted-foreground" />
              </div>
              <h3 className="mb-1 text-lg font-semibold text-foreground">No applications found</h3>
              <p className="text-sm text-muted-foreground">
                {hasActiveFilters
                  ? "Try adjusting your filters."
                  : "No applications yet."}
              </p>
            </div>
          ) : (
            <>
              {/* Desktop Table */}
              <div className="hidden md:block">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-border bg-muted/50">
                      <th className="w-10 px-4 py-3">
                        <Checkbox
                          checked={allSelected}
                          onChange={toggleAll}
                        />
                      </th>
                      {SORTABLE_COLUMNS.map((col) => (
                        <th
                          key={col.key}
                          className="px-3 py-3 text-left"
                        >
                          <button
                            onClick={() => setSort(col.key)}
                            className="flex items-center gap-1 text-xs font-medium uppercase tracking-wider text-muted-foreground hover:text-foreground transition-colors"
                          >
                            {col.label}
                            {sortIcon(col.key)}
                          </button>
                        </th>
                      ))}
                      <th className="w-20 px-4 py-3 text-right text-xs font-medium uppercase tracking-wider text-muted-foreground">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {apps.map((app, index) => (
                      <tr
                        key={app.id}
                        onClick={() => navigate(`/admin/applications/${app.id}`)}
                        className={cn(
                          "cursor-pointer border-b border-border transition-colors duration-150 last:border-0 hover:bg-slate-50",
                          index % 2 === 0 ? "bg-white" : "bg-gray-50/30",
                        )}
                        style={{
                          animationDelay: `${index * 30}ms`,
                          animationFillMode: "forwards",
                        }}
                      >
                        <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                          <Checkbox
                            checked={selectedIds.has(app.id)}
                            onChange={() => toggleOne(app.id)}
                          />
                        </td>
                        <td className="px-3 py-3 text-sm font-medium text-foreground">
                          {app.application_number ?? `APP-${app.id.slice(0, 8)}`}
                        </td>
                        <td className="px-3 py-3">
                          <div className="text-sm font-medium text-foreground">
                            {app.first_name ?? ""} {app.last_name ?? ""}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {app.email ?? ""}
                          </div>
                        </td>
                        <td className="px-3 py-3 text-sm font-medium text-foreground">
                          {formatCurrency(app.loan_amount ?? 0)}
                        </td>
                        <td className="max-w-[140px] truncate px-3 py-3 text-sm capitalize text-foreground">
                          {app.loan_purpose ?? "—"}
                        </td>
                        <td className="px-3 py-3">
                          <span
                            className={cn(
                              "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold",
                              getScoreColor(app.ai_credit_score),
                            )}
                          >
                            {app.ai_credit_score ?? "—"}
                          </span>
                        </td>
                        <td className="px-3 py-3">
                          <span
                            className={cn(
                              "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold",
                              getRiskBadgeClass(app.ai_risk_level),
                            )}
                          >
                            {app.ai_risk_level
                              ? app.ai_risk_level.replace("_", " ")
                              : "—"}
                          </span>
                        </td>
                        <td className="px-3 py-3">
                          <StatusBadge status={app.status} size="sm" />
                        </td>
                        <td className="whitespace-nowrap px-3 py-3 text-sm text-muted-foreground">
                          {formatDate(app.submitted_at)}
                        </td>
                        <td className="px-4 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => navigate(`/admin/applications/${app.id}`)}
                          >
                            <Eye className="h-4 w-4" />
                            Review
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Cards */}
              <div className="space-y-3 p-4 md:hidden">
                {apps.map((app) => (
                  <div
                    key={app.id}
                    onClick={() => navigate(`/admin/applications/${app.id}`)}
                    className="cursor-pointer rounded-xl border border-border bg-card p-4 shadow-sm transition-colors hover:bg-slate-50"
                  >
                    <div className="mb-2 flex items-start justify-between">
                      <div>
                        <p className="text-sm font-medium text-foreground">
                          {app.application_number ?? `APP-${app.id.slice(0, 8)}`}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {app.first_name ?? ""} {app.last_name ?? ""}
                        </p>
                      </div>
                      <StatusBadge status={app.status} size="sm" />
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium text-foreground">
                        {formatCurrency(app.loan_amount ?? 0)}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {formatDate(app.submitted_at)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Pagination */}
              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border px-4 py-3">
                <p className="text-sm text-muted-foreground">
                  Showing {startItem}–{endItem} of {total} applications
                </p>
                <div className="flex items-center gap-1">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page <= 1}
                    onClick={() => setPage(page - 1)}
                  >
                    Previous
                  </Button>
                  {pageNumbers.map((p, i) =>
                    p === "ellipsis" ? (
                      <span key={`e-${i}`} className="px-2 text-sm text-muted-foreground">
                        ...
                      </span>
                    ) : (
                      <Button
                        key={p}
                        variant={p === page ? "default" : "ghost"}
                        size="sm"
                        onClick={() => setPage(p)}
                        className="min-w-[32px]"
                      >
                        {p}
                      </Button>
                    ),
                  )}
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page >= totalPages}
                    onClick={() => setPage(page + 1)}
                  >
                    Next
                  </Button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </PageTransition>
  )
}
