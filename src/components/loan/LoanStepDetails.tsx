import { useWatch } from "react-hook-form"
import type { UseFormReturn } from "react-hook-form"
import { DollarSign, Calendar, FileText, Shield, Building2 } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { LOAN_PURPOSES, REPAYMENT_FREQUENCIES, type LoanFormData } from "@/lib/utils/validators"

const loanPurposeLabels: Record<string, string> = {
  debt_consolidation: "Debt Consolidation",
  home_improvement: "Home Improvement",
  education: "Education",
  medical: "Medical",
  business: "Business",
  vehicle: "Vehicle",
  wedding: "Wedding",
  travel: "Travel",
  emergency: "Emergency",
  other: "Other",
}

const loanPurposeIcons: Record<string, typeof Building2> = {
  debt_consolidation: Building2,
  home_improvement: Building2,
  education: Building2,
  medical: Building2,
  business: Building2,
  vehicle: Building2,
  wedding: Building2,
  travel: Building2,
  emergency: Building2,
  other: FileText,
}

const frequencyLabels: Record<string, string> = {
  weekly: "Weekly",
  bi_weekly: "Bi-Weekly",
  monthly: "Monthly",
  quarterly: "Quarterly",
}

interface LoanStepDetailsProps {
  form: UseFormReturn<LoanFormData>
}

export function LoanStepDetails({ form }: LoanStepDetailsProps) {
  const { register, formState: { errors } } = form
  const loanPurpose = useWatch({ control: form.control, name: "loanPurpose" })
  const hasCollateral = useWatch({ control: form.control, name: "hasCollateral" })

  return (
    <div className="space-y-6">
      <p className="text-sm text-muted-foreground">
        Tell us about the loan you need.
      </p>

      {/* Loan Amount */}
      <div className="space-y-2">
        <Label htmlFor="loan-amount">Loan Amount ($)</Label>
        <div className="relative">
          <DollarSign className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            id="loan-amount"
            type="number"
            placeholder="e.g. 5000"
            className="pl-10"
            hasError={!!errors.loanAmount}
            {...register("loanAmount", { valueAsNumber: true })}
          />
        </div>
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>Min: $100</span>
          <span>Max: $50,000</span>
        </div>
        {errors.loanAmount && (
          <p className="text-xs text-destructive">{errors.loanAmount.message}</p>
        )}
      </div>

      {/* Loan Purpose */}
      <div className="space-y-2">
        <Label>Loan Purpose</Label>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {LOAN_PURPOSES.map((purpose) => {
            const Icon = loanPurposeIcons[purpose]
            const isActive = loanPurpose === purpose
            return (
              <label
                key={purpose}
                htmlFor={`purpose-${purpose}`}
                className={`flex cursor-pointer items-center gap-2 rounded-lg border p-3 text-sm transition-all ${
                  isActive
                    ? "border-accent bg-accent-soft text-accent"
                    : "border-border text-foreground hover:border-accent/50"
                }`}
              >
                <input
                  id={`purpose-${purpose}`}
                  type="radio"
                  value={purpose}
                  className="sr-only"
                  {...register("loanPurpose")}
                />
                <Icon className="h-4 w-4 shrink-0" />
                <span>{loanPurposeLabels[purpose]}</span>
              </label>
            )
          })}
        </div>
        {errors.loanPurpose && (
          <p className="text-xs text-destructive">{errors.loanPurpose.message}</p>
        )}
      </div>

      {/* Purpose Description */}
      <div className="space-y-2">
        <Label htmlFor="purpose-description">Additional Details (optional)</Label>
        <textarea
          id="purpose-description"
          rows={3}
          placeholder="Describe how you plan to use the loan..."
          className={`w-full rounded-lg border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring ${
            errors.loanPurposeDescription ? "border-destructive" : "border-input"
          }`}
          {...register("loanPurposeDescription")}
        />
        {errors.loanPurposeDescription && (
          <p className="text-xs text-destructive">{errors.loanPurposeDescription.message}</p>
        )}
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        {/* Repayment Period */}
        <div className="space-y-2">
          <Label htmlFor="repayment-period">Repayment Period (months)</Label>
          <div className="relative">
            <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="repayment-period"
              type="number"
              placeholder="e.g. 12"
              className="pl-10"
              hasError={!!errors.repaymentPeriodMonths}
              {...register("repaymentPeriodMonths", { valueAsNumber: true })}
            />
          </div>
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>Min: 1 month</span>
            <span>Max: 60 months</span>
          </div>
          {errors.repaymentPeriodMonths && (
            <p className="text-xs text-destructive">{errors.repaymentPeriodMonths.message}</p>
          )}
        </div>

        {/* Repayment Frequency */}
        <div className="space-y-2">
          <Label htmlFor="repayment-frequency">Repayment Frequency</Label>
          <select
            id="repayment-frequency"
            className={`flex h-9 w-full rounded-lg border bg-background px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring ${
              errors.repaymentFrequency ? "border-destructive" : "border-input"
            }`}
            {...register("repaymentFrequency")}
          >
            <option value="">Select frequency</option>
            {REPAYMENT_FREQUENCIES.map((freq) => (
              <option key={freq} value={freq}>
                {frequencyLabels[freq]}
              </option>
            ))}
          </select>
          {errors.repaymentFrequency && (
            <p className="text-xs text-destructive">{errors.repaymentFrequency.message}</p>
          )}
        </div>
      </div>

      {/* Collateral */}
      <div className="space-y-4 rounded-lg border border-border p-4">
        <div className="flex items-start gap-3">
          <Shield className="mt-0.5 h-5 w-5 text-muted-foreground" />
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <Checkbox
                id="has-collateral"
                {...register("hasCollateral")}
              />
              <Label htmlFor="has-collateral" className="cursor-pointer">
                I have collateral to secure this loan
              </Label>
            </div>
          </div>
        </div>

        {hasCollateral && (
          <div className="ml-8 space-y-4 border-l-2 border-accent pl-4">
            <div className="space-y-2">
              <Label htmlFor="collateral-description">Collateral Description</Label>
              <textarea
                id="collateral-description"
                rows={2}
                placeholder="Describe the collateral (e.g. vehicle, land, equipment)..."
                className={`w-full rounded-lg border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring ${
                  errors.collateralDescription ? "border-destructive" : "border-input"
                }`}
                {...register("collateralDescription")}
              />
              {errors.collateralDescription && (
                <p className="text-xs text-destructive">{errors.collateralDescription.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="collateral-value">Estimated Value ($)</Label>
              <div className="relative">
                <DollarSign className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="collateral-value"
                  type="number"
                  placeholder="e.g. 15000"
                  className="pl-10"
                  hasError={!!errors.collateralValue}
                  {...register("collateralValue", { valueAsNumber: true })}
                />
              </div>
              {errors.collateralValue && (
                <p className="text-xs text-destructive">{errors.collateralValue.message}</p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
