import { useState, useMemo } from "react"
import {
  Smartphone,
  Download,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
  X,
  ArrowUpRight,
  ArrowDownLeft,
  Wallet,
  PiggyBank,
  Receipt,
  Landmark,
  CircleDot,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { PageTransition } from "@/components/common/PageTransition"
import { EmptyState } from "@/components/common/EmptyState"
import { StatementUploadCard } from "@/components/transactions/StatementUploadCard"
import { SummaryCards } from "@/components/transactions/SummaryCards"
import { useTransactions } from "@/hooks/useTransactions"
import { formatCurrency } from "@/lib/utils/loanCalculator"
import type { MobileMoneyTransaction } from "@/types/database.types"

const PER_PAGE = 20

const typeConfig: Record<
  string,
  { icon: typeof ArrowUpRight; label: string }
> = {
  send: { icon: ArrowUpRight, label: "Send" },
  receive: { icon: ArrowDownLeft, label: "Receive" },
  withdraw: { icon: Wallet, label: "Withdraw" },
  deposit: { icon: PiggyBank, label: "Deposit" },
  bill_payment: { icon: Receipt, label: "Bill Payment" },
  loan_repayment: { icon: Landmark, label: "Loan Repayment" },
  airtime: { icon: Smartphone, label: "Airtime" },
  other: { icon: CircleDot, label: "Other" },
}

const TYPE_OPTIONS = Object.keys(typeConfig)

function getTypeInfo(type: string) {
  return typeConfig[type] ?? typeConfig.other
}

function exportCSV(rows: MobileMoneyTransaction[]) {
  const headers = ["Date", "Type", "Description", "Amount", "Balance"]
  const csv = [
    headers.join(","),
    ...rows.map((r) =>
      [
        r.transaction_date,
        r.transaction_type,
        `"${(r.description ?? "").replace(/"/g, '""')}"`,
        r.amount,
        r.balance ?? "",
      ].join(","),
    ),
  ].join("\n")

  const blob = new Blob([csv], { type: "text/csv" })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = "transactions.csv"
  a.click()
  URL.revokeObjectURL(url)
}

export default function MobileMoneyPage() {
  const { transactions, summary, loading, upload } = useTransactions()

  // Filters
  const [dateFrom, setDateFrom] = useState("")
  const [dateTo, setDateTo] = useState("")
  const [selectedTypes, setSelectedTypes] = useState<string[]>([])
  const [provider, setProvider] = useState("")
  const [amountMin, setAmountMin] = useState("")
  const [amountMax, setAmountMax] = useState("")
  const [showFilters, setShowFilters] = useState(false)
  const [page, setPage] = useState(1)

  const filtered = useMemo(() => {
    let list = transactions

    if (dateFrom) {
      list = list.filter((t) => t.transaction_date >= dateFrom)
    }
    if (dateTo) {
      list = list.filter((t) => t.transaction_date <= dateTo)
    }
    if (selectedTypes.length > 0) {
      list = list.filter((t) => selectedTypes.includes(t.transaction_type))
    }
    if (provider) {
      // Provider isn't on the transaction level, so we skip or show all
    }
    if (amountMin) {
      list = list.filter((t) => t.amount >= Number(amountMin))
    }
    if (amountMax) {
      list = list.filter((t) => t.amount <= Number(amountMax))
    }

    return list
  }, [transactions, dateFrom, dateTo, selectedTypes, provider, amountMin, amountMax])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE))
  const safePage = Math.min(page, totalPages)
  const paginated = filtered.slice((safePage - 1) * PER_PAGE, safePage * PER_PAGE)
  const hasFilters =
    dateFrom || dateTo || selectedTypes.length > 0 || provider || amountMin || amountMax

  const filterContent = (
    <div className="space-y-4">
      {/* Date range */}
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1">
          <Label className="text-xs text-muted-foreground">From</Label>
          <Input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
        </div>
        <div className="space-y-1">
          <Label className="text-xs text-muted-foreground">To</Label>
          <Input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
        </div>
      </div>

      {/* Type multi-select */}
      <div className="space-y-1.5">
        <Label className="text-xs text-muted-foreground">Transaction Type</Label>
        <div className="flex flex-wrap gap-1.5">
          {TYPE_OPTIONS.map((t) => {
            const active = selectedTypes.includes(t)
            return (
              <button
                key={t}
                type="button"
                onClick={() =>
                  setSelectedTypes((prev) =>
                    active ? prev.filter((x) => x !== t) : [...prev, t],
                  )
                }
                className={cn(
                  "rounded-md border px-2 py-1 text-xs transition-all",
                  active
                    ? "border-accent bg-accent-soft text-accent"
                    : "border-border text-muted-foreground hover:border-accent/50",
                )}
              >
                {getTypeInfo(t).label}
              </button>
            )
          })}
        </div>
      </div>

      {/* Amount range */}
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1">
          <Label className="text-xs text-muted-foreground">Min Amount</Label>
          <Input
            type="number"
            placeholder="$0"
            value={amountMin}
            onChange={(e) => setAmountMin(e.target.value)}
          />
        </div>
        <div className="space-y-1">
          <Label className="text-xs text-muted-foreground">Max Amount</Label>
          <Input
            type="number"
            placeholder="$99999"
            value={amountMax}
            onChange={(e) => setAmountMax(e.target.value)}
          />
        </div>
      </div>

      {hasFilters && (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            setDateFrom("")
            setDateTo("")
            setSelectedTypes([])
            setProvider("")
            setAmountMin("")
            setAmountMax("")
          }}
          className="gap-1.5 text-xs"
        >
          <X className="h-3 w-3" />
          Clear filters
        </Button>
      )}
    </div>
  )

  return (
    <PageTransition>
      <div className="space-y-6">
        {/* Upload card */}
        <StatementUploadCard onUpload={upload} />

        {/* Summary */}
        <SummaryCards summary={summary} loading={loading} />

        {/* Filters bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowFilters(!showFilters)}
              className="gap-1.5 md:hidden"
            >
              <SlidersHorizontal className="h-4 w-4" />
              Filters
              {hasFilters && (
                <span className="flex h-4 w-4 items-center justify-center rounded-full bg-accent text-[10px] text-accent-foreground">
                  {selectedTypes.length +
                    (dateFrom || dateTo ? 1 : 0) +
                    (amountMin || amountMax ? 1 : 0)}
                </span>
              )}
            </Button>

            {/* Desktop filters inline */}
            <div className="hidden items-center gap-3 md:flex">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4 text-muted-foreground" />
                <Input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className="h-8 w-36 text-xs"
                  placeholder="From"
                />
                <span className="text-xs text-muted-foreground">—</span>
                <Input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className="h-8 w-36 text-xs"
                  placeholder="To"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => exportCSV(filtered)}
              className="gap-1.5"
            >
              <Download className="h-4 w-4" />
              Export CSV
            </Button>
          </div>
        </div>

        {/* Mobile filter drawer */}
        {showFilters && (
          <div className="fixed inset-0 z-50 md:hidden">
            <div
              className="absolute inset-0 bg-black/50 backdrop-blur-sm"
              onClick={() => setShowFilters(false)}
            />
            <div className="absolute bottom-0 left-0 right-0 max-h-[80vh] animate-slide-in-right overflow-y-auto rounded-t-xl border border-border bg-card p-5 shadow-xl">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="font-semibold text-foreground">Filters</h3>
                <button
                  onClick={() => setShowFilters(false)}
                  className="rounded-md p-1 text-muted-foreground hover:text-foreground"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              {filterContent}
              <div className="mt-4">
                <Button
                  className="w-full"
                  onClick={() => setShowFilters(false)}
                >
                  Apply
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Desktop additional filters (type + amount) */}
        <div className="hidden items-center gap-3 md:flex">
          {TYPE_OPTIONS.map((t) => {
            const active = selectedTypes.includes(t)
            return (
              <button
                key={t}
                type="button"
                onClick={() =>
                  setSelectedTypes((prev) =>
                    active ? prev.filter((x) => x !== t) : [...prev, t],
                  )
                }
                className={cn(
                  "rounded-md border px-2 py-1 text-xs transition-all",
                  active
                    ? "border-accent bg-accent-soft text-accent"
                    : "border-border text-muted-foreground hover:border-accent/50",
                )}
              >
                {getTypeInfo(t).label}
              </button>
            )
          })}
          <Input
            type="number"
            placeholder="Min $"
            value={amountMin}
            onChange={(e) => setAmountMin(e.target.value)}
            className="h-8 w-24 text-xs"
          />
          <span className="text-xs text-muted-foreground">—</span>
          <Input
            type="number"
            placeholder="Max $"
            value={amountMax}
            onChange={(e) => setAmountMax(e.target.value)}
            className="h-8 w-24 text-xs"
          />
        </div>

        {/* Transaction table / card list */}
        <div className="rounded-xl border border-border bg-card shadow-sm">
          {/* Table header */}
          {!loading && filtered.length > 0 && (
            <div className="hidden border-b border-border px-4 py-3 text-xs font-medium uppercase tracking-wider text-muted-foreground md:grid md:grid-cols-[140px_100px_1fr_100px_100px] md:gap-4">
              <span>Date</span>
              <span>Type</span>
              <span>Description</span>
              <span className="text-right">Amount</span>
              <span className="text-right">Balance</span>
            </div>
          )}

          {/* Loading */}
          {loading && (
            <div className="space-y-2 p-4">
              {Array.from({ length: 5 }).map((_, i) => (
                <div
                  key={i}
                  className="h-12 animate-pulse-shimmer rounded-lg bg-gradient-to-r from-slate-100 via-slate-200 to-slate-100 bg-[length:200%_100%]"
                />
              ))}
            </div>
          )}

          {/* Empty */}
          {!loading && filtered.length === 0 && (
            <EmptyState
              icon={Smartphone}
              title="No transactions yet"
              description="Upload a mobile money statement to see your transaction history"
            />
          )}

          {/* Desktop rows */}
          {!loading && paginated.length > 0 && (
            <div className="hidden divide-y divide-border md:block">
              {paginated.map((txn) => {
                const info = getTypeInfo(txn.transaction_type)
                const Icon = info.icon
                const isCredit =
                  txn.transaction_type === "receive" ||
                  txn.transaction_type === "deposit"
                return (
                  <div
                    key={txn.id}
                    className="grid grid-cols-[140px_100px_1fr_100px_100px] gap-4 px-4 py-3 text-sm transition-colors hover:bg-muted/30"
                  >
                    <span className="text-muted-foreground">
                      {new Date(txn.transaction_date).toLocaleDateString()}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Icon className="h-3.5 w-3.5 text-muted-foreground" />
                      {info.label}
                    </span>
                    <span className="truncate text-foreground">
                      {txn.description ?? "—"}
                    </span>
                    <span
                      className={cn(
                        "text-right font-medium tabular-nums",
                        isCredit ? "text-success" : "text-destructive",
                      )}
                    >
                      {isCredit ? "+" : "-"}
                      {formatCurrency(Math.abs(txn.amount))}
                    </span>
                    <span className="text-right tabular-nums text-muted-foreground">
                      {txn.balance != null ? formatCurrency(txn.balance) : "—"}
                    </span>
                  </div>
                )
              })}
            </div>
          )}

          {/* Mobile card list */}
          {!loading && paginated.length > 0 && (
            <div className="divide-y divide-border md:hidden">
              {paginated.map((txn) => {
                const info = getTypeInfo(txn.transaction_type)
                const Icon = info.icon
                const isCredit =
                  txn.transaction_type === "receive" ||
                  txn.transaction_type === "deposit"
                return (
                  <div key={txn.id} className="p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex items-start gap-3">
                        <div
                          className={cn(
                            "mt-0.5 rounded-lg p-2",
                            isCredit ? "bg-success/10" : "bg-destructive/10",
                          )}
                        >
                          <Icon
                            className={cn(
                              "h-4 w-4",
                              isCredit ? "text-success" : "text-destructive",
                            )}
                          />
                        </div>
                        <div>
                          <p className="text-sm font-medium text-foreground">
                            {info.label}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {new Date(txn.transaction_date).toLocaleDateString()}
                          </p>
                          {txn.description && (
                            <p className="mt-0.5 text-xs text-muted-foreground">
                              {txn.description}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="text-right">
                        <p
                          className={cn(
                            "text-sm font-medium tabular-nums",
                            isCredit ? "text-success" : "text-destructive",
                          )}
                        >
                          {isCredit ? "+" : "-"}
                          {formatCurrency(Math.abs(txn.amount))}
                        </p>
                        {txn.balance != null && (
                          <p className="text-xs text-muted-foreground">
                            Bal: {formatCurrency(txn.balance)}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Pagination */}
        {!loading && totalPages > 1 && (
          <div className="flex items-center justify-between">
            <p className="text-xs text-muted-foreground">
              Showing {(safePage - 1) * PER_PAGE + 1}–
              {Math.min(safePage * PER_PAGE, filtered.length)} of{" "}
              {filtered.length}
            </p>
            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="sm"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                const start = Math.max(1, safePage - 2)
                const pageNum = start + i
                if (pageNum > totalPages) return null
                return (
                  <Button
                    key={pageNum}
                    variant={safePage === pageNum ? "default" : "outline"}
                    size="sm"
                    className="min-w-8"
                    onClick={() => setPage(pageNum)}
                  >
                    {pageNum}
                  </Button>
                )
              })}
              <Button
                variant="outline"
                size="sm"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </div>
    </PageTransition>
  )
}
