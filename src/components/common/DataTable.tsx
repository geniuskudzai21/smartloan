import type { ReactNode } from "react"
import { cn } from "@/lib/utils"
import { SkeletonCard } from "./SkeletonCard"
import { EmptyState } from "./EmptyState"
import { Inbox } from "lucide-react"

interface Column<T> {
  key: keyof T
  label: string
  render?: (value: T[keyof T], row: T) => ReactNode
  className?: string
  hideOnMobile?: boolean
}

interface DataTableProps<T> {
  columns: Column<T>[]
  data: T[]
  loading?: boolean
  emptyMessage?: string
  onRowClick?: (row: T) => void
  keyExtractor: (row: T) => string
}

export function DataTable<T>({
  columns,
  data,
  loading = false,
  emptyMessage = "No data found",
  onRowClick,
  keyExtractor,
}: DataTableProps<T>) {
  if (loading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <SkeletonCard key={i} lines={2} />
        ))}
      </div>
    )
  }

  if (data.length === 0) {
    return (
      <EmptyState
        icon={Inbox}
        title="Nothing here yet"
        description={emptyMessage}
      />
    )
  }

  return (
    <>
      {/* Desktop table */}
      <div className="hidden overflow-hidden rounded-xl border border-border md:block">
        <table className="w-full">
          <thead>
            <tr className="border-b border-border bg-muted/50">
              {columns.map((col) => (
                <th
                  key={String(col.key)}
                  className={cn(
                    "px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground",
                    col.className,
                  )}
                >
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.map((row) => (
              <tr
                key={keyExtractor(row)}
                onClick={() => onRowClick?.(row)}
                className={cn(
                  "border-b border-border transition-colors duration-150 last:border-0",
                  onRowClick
                    ? "cursor-pointer hover:bg-muted/30"
                    : "hover:bg-muted/10",
                )}
              >
                {columns.map((col) => (
                  <td
                    key={String(col.key)}
                    className={cn("px-4 py-3 text-sm text-foreground", col.className)}
                  >
                    {col.render
                      ? col.render(row[col.key], row)
                      : String(row[col.key] ?? "")}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile card list */}
      <div className="space-y-3 md:hidden">
        {data.map((row) => (
          <div
            key={keyExtractor(row)}
            onClick={() => onRowClick?.(row)}
            className={cn(
              "rounded-xl border border-border bg-card p-4 shadow-sm transition-colors duration-150",
              onRowClick && "cursor-pointer hover:bg-muted/30",
            )}
          >
            {columns
              .filter((col) => !col.hideOnMobile)
              .map((col) => (
                <div
                  key={String(col.key)}
                  className="flex items-center justify-between py-1"
                >
                  <span className="text-xs font-medium text-muted-foreground">
                    {col.label}
                  </span>
                  <span className="text-sm text-foreground">
                    {col.render
                      ? col.render(row[col.key], row)
                      : String(row[col.key] ?? "")}
                  </span>
                </div>
              ))}
          </div>
        ))}
      </div>
    </>
  )
}
