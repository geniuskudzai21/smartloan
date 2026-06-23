import { useEffect, useState, useRef } from "react"

interface CreditScoreGaugeProps {
  score: number
}

const RADIUS = 70
const CIRCUMFERENCE = 2 * Math.PI * RADIUS
const VIEWBOX_SIZE = 180

function getScoreColor(score: number): string {
  if (score >= 800) return "#22c55e"
  if (score >= 600) return "#3b82f6"
  if (score >= 400) return "#f59e0b"
  return "#ef4444"
}

function getScoreLabel(score: number): string {
  if (score >= 800) return "Excellent"
  if (score >= 600) return "Good"
  if (score >= 400) return "Fair"
  return "Poor"
}

function getScoreZoneColor(score: number): string {
  if (score >= 800) return "bg-green-500"
  if (score >= 600) return "bg-blue-500"
  if (score >= 400) return "bg-amber-500"
  return "bg-red-500"
}

export function CreditScoreGauge({ score }: CreditScoreGaugeProps) {
  const [animatedOffset, setAnimatedOffset] = useState(CIRCUMFERENCE)
  const [displayedScore, setDisplayedScore] = useState(0)
  const frameRef = useRef<number | null>(null)

  useEffect(() => {
    const duration = 1200
    const startTime = performance.now()

    function animate(currentTime: number) {
      const elapsed = currentTime - startTime
      const progress = Math.min(elapsed / duration, 1)
      const eased = 1 - Math.pow(1 - progress, 3)

      const currentScore = Math.round(eased * score)
      setDisplayedScore(currentScore)

      const offset = CIRCUMFERENCE - (eased * score / 1000) * CIRCUMFERENCE
      setAnimatedOffset(offset)

      if (progress < 1) {
        frameRef.current = requestAnimationFrame(animate)
      }
    }

    frameRef.current = requestAnimationFrame(animate)

    return () => {
      if (frameRef.current) cancelAnimationFrame(frameRef.current)
    }
  }, [score])

  const color = getScoreColor(score)
  const label = getScoreLabel(score)

  return (
    <div className="flex flex-col items-center">
      <svg
        width={VIEWBOX_SIZE}
        height={VIEWBOX_SIZE}
        viewBox={`0 0 ${VIEWBOX_SIZE} ${VIEWBOX_SIZE}`}
        className="overflow-visible"
      >
        <circle
          cx={VIEWBOX_SIZE / 2}
          cy={VIEWBOX_SIZE / 2}
          r={RADIUS}
          fill="none"
          stroke="hsl(var(--muted))"
          strokeWidth={12}
        />
        <circle
          cx={VIEWBOX_SIZE / 2}
          cy={VIEWBOX_SIZE / 2}
          r={RADIUS}
          fill="none"
          stroke={color}
          strokeWidth={12}
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={animatedOffset}
          transform={`rotate(-90 ${VIEWBOX_SIZE / 2} ${VIEWBOX_SIZE / 2})`}
          className="transition-colors duration-300"
        />
        <text
          x={VIEWBOX_SIZE / 2}
          y={VIEWBOX_SIZE / 2 - 6}
          textAnchor="middle"
          className="fill-foreground"
          style={{ fontSize: 28, fontWeight: 700 }}
        >
          {displayedScore}
        </text>
        <text
          x={VIEWBOX_SIZE / 2}
          y={VIEWBOX_SIZE / 2 + 18}
          textAnchor="middle"
          className="fill-muted-foreground"
          style={{ fontSize: 11 }}
        >
          out of 1000
        </text>
      </svg>
      <span
        className={`mt-2 rounded-full px-3 py-0.5 text-xs font-semibold text-white ${getScoreZoneColor(score)}`}
      >
        {label}
      </span>
    </div>
  )
}
