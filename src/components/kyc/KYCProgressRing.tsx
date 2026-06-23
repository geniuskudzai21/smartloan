import { useEffect, useState } from "react"
import { cn } from "@/lib/utils"

interface KYCProgressRingProps {
  percentage: number
  size?: number
  strokeWidth?: number
  className?: string
}

export function KYCProgressRing({
  percentage,
  size = 120,
  strokeWidth = 8,
  className,
}: KYCProgressRingProps) {
  const radius = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius
  const clamped = Math.min(100, Math.max(0, percentage))
  const targetOffset = circumference - (clamped / 100) * circumference
  const [animatedOffset, setAnimatedOffset] = useState(circumference)

  useEffect(() => {
    const timer = setTimeout(() => setAnimatedOffset(targetOffset), 100)
    return () => clearTimeout(timer)
  }, [targetOffset])

  const statusColor =
    clamped === 100
      ? "text-success"
      : clamped >= 60
        ? "text-accent"
        : clamped >= 25
          ? "text-warning"
          : "text-muted-foreground"

  return (
    <div className={cn("relative inline-flex items-center justify-center", className)}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-muted"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={animatedOffset}
          strokeLinecap="round"
          className={`transition-all duration-1000 ease-out ${statusColor}`}
        />
      </svg>
      <div className="absolute flex flex-col items-center">
        <span className="text-2xl font-bold text-foreground">
          {clamped}%
        </span>
      </div>
    </div>
  )
}
