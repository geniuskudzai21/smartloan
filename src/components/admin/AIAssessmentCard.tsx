import { useState } from "react"
import { Sparkles, Eye, CheckCircle2, XCircle } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { CreditScoreGauge } from "@/components/admin/CreditScoreGauge"
import { cn } from "@/lib/utils"
import type { RiskLevel } from "@/types/database.types"

interface AIAssessment {
  ai_credit_score: number
  ai_risk_level: RiskLevel
  ai_recommendation: "approve" | "reject" | "manual_review"
  ai_explanation: string
  ai_assessed_at: string
}

interface AIAssessmentCardProps {
  assessment: AIAssessment | null
  onRunAssessment: () => Promise<void>
  loading: boolean
}

function getRiskBadgeConfig(risk: RiskLevel) {
  switch (risk) {
    case "low":
      return { label: "Low Risk", className: "bg-green-100 text-green-700" }
    case "medium":
      return { label: "Medium Risk", className: "bg-amber-100 text-amber-700" }
    case "high":
      return { label: "High Risk", className: "bg-red-100 text-red-700 animate-pulse-ring" }
    case "very_high":
      return { label: "Very High Risk", className: "bg-red-100 text-red-700 animate-pulse-ring" }
  }
}

function getRecommendationConfig(rec: AIAssessment["ai_recommendation"]) {
  switch (rec) {
    case "approve":
      return {
        label: "Approve",
        icon: CheckCircle2,
        className: "bg-green-50 text-green-700 border-green-200",
      }
    case "reject":
      return {
        label: "Reject",
        icon: XCircle,
        className: "bg-red-50 text-red-700 border-red-200",
      }
    case "manual_review":
      return {
        label: "Manual Review",
        icon: Eye,
        className: "bg-amber-50 text-amber-700 border-amber-200",
      }
  }
}

function formatTimestamp(dateStr: string): string {
  return new Date(dateStr).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })
}

export function AIAssessmentCard({
  assessment,
  onRunAssessment,
  loading,
}: AIAssessmentCardProps) {
  const [expanded, setExpanded] = useState(false)
  const [animating, setAnimating] = useState(false)

  const handleRunAssessment = async () => {
    setAnimating(true)
    try {
      await onRunAssessment()
    } finally {
      setAnimating(false)
    }
  }

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Sparkles className="h-4 w-4 text-accent" />
            AI Assessment
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center gap-4 py-6">
            <div className="h-40 w-40 animate-pulse rounded-full bg-muted" />
            <div className="h-4 w-32 animate-pulse rounded bg-muted" />
            <div className="h-4 w-48 animate-pulse rounded bg-muted" />
          </div>
        </CardContent>
      </Card>
    )
  }

  if (!assessment) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Sparkles className="h-4 w-4 text-accent" />
            AI Assessment
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div
            className={cn(
              "flex flex-col items-center gap-4 py-6 text-center transition-all duration-300",
              animating && "scale-95 opacity-0",
            )}
          >
            <Sparkles className="h-12 w-12 text-accent" />
            <div>
              <p className="text-sm font-medium text-foreground">
                AI Assessment Pending
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Run AI assessment to evaluate this application
              </p>
            </div>
            <Button
              variant="default"
              className="bg-accent text-accent-foreground hover:bg-accent/90"
              onClick={handleRunAssessment}
              disabled={animating}
            >
              {animating ? (
                <>
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                  Analysing applicant data...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Run AI Assessment
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
    )
  }

  const riskConfig = getRiskBadgeConfig(assessment.ai_risk_level)
  const recConfig = getRecommendationConfig(assessment.ai_recommendation)
  const RecIcon = recConfig.icon
  const explanationTruncated = assessment.ai_explanation.length > 150

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="flex items-center gap-2 text-base">
          <Sparkles className="h-4 w-4 text-accent" />
          AI Assessment
        </CardTitle>
        <Button
          variant="ghost"
          size="sm"
          onClick={handleRunAssessment}
          disabled={animating}
        >
          <Sparkles className="h-3.5 w-3.5" />
          Re-run
        </Button>
      </CardHeader>
      <CardContent>
        <div className={cn("space-y-4", animating && "animate-scale-in")}>
          <div className="flex justify-center">
            <CreditScoreGauge score={assessment.ai_credit_score} />
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2">
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold",
                riskConfig.className,
              )}
            >
              {riskConfig.label}
            </span>
            <Badge
              variant="outline"
              className={cn(
                "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold",
                recConfig.className,
              )}
            >
              <RecIcon className="h-3.5 w-3.5" />
              {recConfig.label}
            </Badge>
          </div>

          <div>
            <p className="mb-1 text-xs font-medium text-muted-foreground">
              Assessment Explanation
            </p>
            <div className="relative">
              <p
                className={cn(
                  "text-sm text-foreground",
                  !expanded && explanationTruncated && "line-clamp-2",
                )}
              >
                {assessment.ai_explanation}
              </p>
              {explanationTruncated && (
                <button
                  onClick={() => setExpanded(!expanded)}
                  className="mt-1 text-xs font-medium text-primary hover:text-primary-light transition-colors"
                >
                  {expanded ? "Show less" : "Read more"}
                </button>
              )}
            </div>
          </div>

          <p className="text-xs text-muted-foreground">
            Assessed {formatTimestamp(assessment.ai_assessed_at)}
          </p>
        </div>
      </CardContent>
    </Card>
  )
}
