import { cn } from "@/lib/utils"

interface SkeletonCardProps {
  className?: string
  lines?: number
}

export function SkeletonCard({ className, lines = 3 }: SkeletonCardProps) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-xl border border-border bg-card p-6 shadow-sm",
        className,
      )}
    >
      <div className="space-y-3">
        <div className="h-4 w-1/3 rounded bg-slate-200" />
        {Array.from({ length: lines }).map((_, i) => (
          <div
            key={i}
            className={cn(
              "h-3 rounded bg-slate-200",
              i === lines - 1 ? "w-2/3" : "w-full",
            )}
          />
        ))}
      </div>
      <div className="absolute inset-0 -translate-x-full animate-pulse-shimmer bg-gradient-to-r from-transparent via-white/40 to-transparent bg-[length:200%_100%]" />
    </div>
  )
}
