import type { UseFormReturn } from "react-hook-form"
import { FileText, Shield, CheckCircle2 } from "lucide-react"
import { calculateLoan, formatCurrency } from "@/lib/utils/loanCalculator"
import type { LoanFormData } from "@/lib/utils/validators"

const employmentLabels: Record<string, string> = {
  employed: "Employed (Full-time / Part-time)",
  "self-employed": "Self-Employed / Freelancer",
  unemployed: "Unemployed",
  retired: "Retired",
  student: "Student",
}

const purposeLabels: Record<string, string> = {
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

const frequencyLabels: Record<string, string> = {
  weekly: "Weekly",
  bi_weekly: "Bi-Weekly",
  monthly: "Monthly",
  quarterly: "Quarterly",
}

interface LoanStepReviewProps {
  form: UseFormReturn<LoanFormData>
}

export function LoanStepReview({ form }: LoanStepReviewProps) {
  const values = form.getValues()

  const calc = calculateLoan(values.loanAmount || 0, values.repaymentPeriodMonths || 1)

  function totalIncome(): number {
    return (values.monthlyIncome || 0) + (values.otherIncome || 0)
  }

  function disposableIncome(): number {
    return totalIncome() - (values.monthlyExpenses || 0)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <CheckCircle2 className="h-5 w-5 text-success" />
        <p className="text-sm text-muted-foreground">
          Please review your application details before submitting.
        </p>
      </div>

      {/* Personal & Employment */}
      <section>
        <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-foreground">
          <FileText className="h-4 w-4 text-accent" />
          Personal & Employment
        </h3>
        <div className="rounded-lg border border-border bg-muted/30 p-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <ReviewItem label="Employment Type" value={employmentLabels[values.employmentType] ?? values.employmentType} />
            {values.employerName && <ReviewItem label="Employer" value={values.employerName} />}
            <ReviewItem label="Monthly Income" value={formatCurrency(values.monthlyIncome || 0)} />
            <ReviewItem label="Other Income" value={formatCurrency(values.otherIncome || 0)} />
            <ReviewItem label="Monthly Expenses" value={formatCurrency(values.monthlyExpenses || 0)} />
            <ReviewItem label="Existing Loans" value={formatCurrency(values.existingLoansAmount || 0)} />
          </div>
        </div>
      </section>

      {/* Loan Details */}
      <section>
        <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-foreground">
          <Shield className="h-4 w-4 text-accent" />
          Loan Details
        </h3>
        <div className="rounded-lg border border-border bg-muted/30 p-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <ReviewItem label="Loan Amount" value={formatCurrency(values.loanAmount || 0)} />
            <ReviewItem label="Loan Purpose" value={purposeLabels[values.loanPurpose] ?? values.loanPurpose} />
            {values.loanPurposeDescription && (
              <ReviewItem label="Description" value={values.loanPurposeDescription} className="sm:col-span-2" />
            )}
            <ReviewItem label="Repayment Period" value={`${values.repaymentPeriodMonths} months`} />
            <ReviewItem label="Frequency" value={frequencyLabels[values.repaymentFrequency] ?? values.repaymentFrequency} />
            <ReviewItem label="Collateral" value={values.hasCollateral ? "Yes" : "No"} />
            {values.hasCollateral && values.collateralDescription && (
              <ReviewItem label="Collateral Description" value={values.collateralDescription} />
            )}
            {values.hasCollateral && values.collateralValue && (
              <ReviewItem label="Collateral Value" value={formatCurrency(values.collateralValue)} />
            )}
          </div>
        </div>
      </section>

      {/* Loan Summary */}
      <section>
        <h3 className="mb-3 text-sm font-semibold text-foreground">Loan Summary</h3>
        <div className="rounded-lg border border-accent bg-accent-soft p-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <ReviewItem label="Monthly Payment" value={formatCurrency(calc.monthlyPayment)} />
            <ReviewItem label="Total Payable" value={formatCurrency(calc.totalPayment)} />
            <ReviewItem label="Total Interest" value={formatCurrency(calc.totalInterest)} />
          </div>
          <div className="mt-3 border-t border-accent/20 pt-3">
            <ReviewItem
              label="Disposable Monthly Income"
              value={formatCurrency(disposableIncome())}
            />
            {(disposableIncome() > 0 && calc.monthlyPayment > disposableIncome() * 0.5) && (
              <p className="mt-2 text-xs text-warning">
                Your monthly payment exceeds 50% of your disposable income. Consider a smaller loan or longer term.
              </p>
            )}
          </div>
        </div>
      </section>

      <div className="rounded-lg border border-border bg-muted/30 p-4 text-center text-sm text-muted-foreground">
        By submitting, you agree to the terms and conditions of the loan agreement.
      </div>
    </div>
  )
}

function ReviewItem({ label, value, className }: { label: string; value: string; className?: string }) {
  return (
    <div className={className}>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-sm font-medium text-foreground">{value || "—"}</p>
    </div>
  )
}
