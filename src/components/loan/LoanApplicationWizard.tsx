import { useState, useCallback } from "react"
import { useForm } from "react-hook-form"
import { useNavigate } from "react-router-dom"
import { ArrowLeft, ArrowRight, Check, Loader2 } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/hooks/useAuth"
import { createDraft } from "@/lib/api/applications"
import { loanStep1Schema, loanStep2Schema, type LoanFormData } from "@/lib/utils/validators"
import { LoanCalculatorPanel } from "./LoanCalculatorPanel"
import { LoanStepPersonal } from "./LoanStepPersonal"
import { LoanStepDetails } from "./LoanStepDetails"
import { LoanStepReview } from "./LoanStepReview"

const steps = [
  { number: 1, label: "Personal & Employment" },
  { number: 2, label: "Loan Details" },
  { number: 3, label: "Review & Submit" },
]

const step1Fields: (keyof LoanFormData)[] = [
  "employmentType",
  "employerName",
  "monthlyIncome",
  "otherIncome",
  "monthlyExpenses",
  "existingLoansAmount",
]

const step2Fields: (keyof LoanFormData)[] = [
  "loanAmount",
  "loanPurpose",
  "loanPurposeDescription",
  "repaymentPeriodMonths",
  "repaymentFrequency",
  "hasCollateral",
  "collateralDescription",
  "collateralValue",
]

export function LoanApplicationWizard() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [step, setStep] = useState(1)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const form = useForm<LoanFormData>({
    defaultValues: {
      employmentType: undefined,
      employerName: "",
      monthlyIncome: undefined,
      otherIncome: 0,
      monthlyExpenses: 0,
      existingLoansAmount: 0,
      loanAmount: undefined,
      loanPurpose: undefined,
      loanPurposeDescription: "",
      repaymentPeriodMonths: undefined,
      repaymentFrequency: undefined,
      hasCollateral: false,
      collateralDescription: "",
      collateralValue: undefined,
    },
  })

  const handleNext = useCallback(async () => {
    const fields = step === 1 ? step1Fields : step2Fields
    const schema = step === 1 ? loanStep1Schema : loanStep2Schema

    const values = form.getValues()
    const result = schema.safeParse(values)

    if (result.success) {
      setStep((s) => s + 1)
    } else {
      const fieldErrors = result.error.flatten().fieldErrors
      for (const [field, messages] of Object.entries(fieldErrors)) {
        if (messages?.[0]) {
          form.setError(field as keyof LoanFormData, {
            message: messages[0],
          })
        }
      }
      form.trigger(fields as unknown as (keyof LoanFormData)[])
    }
  }, [step, form])

  const handleBack = useCallback(() => {
    setStep((s) => s - 1)
  }, [])

  const handleSubmit = useCallback(async () => {
    if (!user) return
    setIsSubmitting(true)

    try {
      const values = form.getValues()
      await createDraft({
        applicant_id: user.id,
        employment_type: values.employmentType,
        employer_name: values.employerName || null,
        monthly_income: values.monthlyIncome,
        other_income: values.otherIncome,
        monthly_expenses: values.monthlyExpenses,
        existing_loans_amount: values.existingLoansAmount,
        loan_amount: values.loanAmount,
        loan_purpose: values.loanPurpose,
        loan_purpose_description: values.loanPurposeDescription || null,
        repayment_period_months: values.repaymentPeriodMonths,
        repayment_frequency: values.repaymentFrequency,
        has_collateral: values.hasCollateral,
        collateral_description: values.collateralDescription || null,
        collateral_value: values.collateralValue || null,
      })
      navigate("/dashboard", { replace: true })
    } catch {
      form.setError("root", { message: "Failed to submit application. Please try again." })
    } finally {
      setIsSubmitting(false)
    }
  }, [user, form, navigate])

  const progress = ((step - 1) / 2) * 100

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_320px]">
      {/* Main wizard */}
      <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
        {/* Progress bar */}
        <div className="mb-8">
          <div className="relative mb-4 h-2 rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-accent transition-all duration-500 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="flex justify-between">
            {steps.map((s) => (
              <div key={s.number} className="flex flex-col items-center">
                <div
                  className={cn(
                    "flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold transition-all duration-300",
                    step > s.number
                      ? "bg-accent text-accent-foreground"
                      : step === s.number
                        ? "bg-accent text-accent-foreground ring-2 ring-accent ring-offset-2"
                        : "bg-muted text-muted-foreground",
                  )}
                >
                  {step > s.number ? (
                    <Check className="h-4 w-4" />
                  ) : (
                    s.number
                  )}
                </div>
                <span
                  className={cn(
                    "mt-1.5 text-xs font-medium max-md:hidden",
                    step >= s.number ? "text-foreground" : "text-muted-foreground",
                  )}
                >
                  {s.label}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Step content */}
        <div key={step} className="animate-fade-in-up">
          {step === 1 && <LoanStepPersonal form={form} />}
          {step === 2 && <LoanStepDetails form={form} />}
          {step === 3 && <LoanStepReview form={form} />}
        </div>

        {/* Root error */}
        {form.formState.errors.root && (
          <div className="mt-4 rounded-lg border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {form.formState.errors.root.message}
          </div>
        )}

        {/* Navigation */}
        <div className="mt-8 flex items-center justify-between border-t border-border pt-6">
          <Button
            variant="outline"
            onClick={step === 1 ? () => navigate("/dashboard") : handleBack}
            className="gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            {step === 1 ? "Cancel" : "Back"}
          </Button>

          {step < 3 ? (
            <Button onClick={handleNext} className="gap-2">
              Next
              <ArrowRight className="h-4 w-4" />
            </Button>
          ) : (
            <Button
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="gap-2 bg-accent text-accent-foreground hover:bg-accent/90"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Submitting...
                </>
              ) : (
                <>
                  <Check className="h-4 w-4" />
                  Submit Application
                </>
              )}
            </Button>
          )}
        </div>
      </div>

      {/* Calculator panel */}
      <LoanCalculatorPanel control={form.control} />
    </div>
  )
}
