import { useWatch } from "react-hook-form"
import type { UseFormReturn } from "react-hook-form"
import { Briefcase, DollarSign, PiggyBank, Receipt, Landmark } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { EMPLOYMENT_TYPES, type LoanFormData } from "@/lib/utils/validators"

const employmentLabels: Record<string, string> = {
  employed: "Employed (Full-time / Part-time)",
  "self-employed": "Self-Employed / Freelancer",
  unemployed: "Unemployed",
  retired: "Retired",
  student: "Student",
}

interface LoanStepPersonalProps {
  form: UseFormReturn<LoanFormData>
}

export function LoanStepPersonal({ form }: LoanStepPersonalProps) {
  const { register, formState: { errors } } = form
  const employmentType = useWatch({ control: form.control, name: "employmentType" })
  const showEmployer = employmentType === "employed" || employmentType === "self-employed"

  return (
    <div className="space-y-6">
      <p className="text-sm text-muted-foreground">
        Tell us about your employment and financial situation.
      </p>

      {/* Employment Type */}
      <div className="space-y-2">
        <Label>Employment Type</Label>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3">
          {EMPLOYMENT_TYPES.map((type) => (
            <label
              key={type}
              htmlFor={`emp-${type}`}
              className={`flex cursor-pointer items-center gap-2 rounded-lg border p-3 text-sm transition-all ${
                employmentType === type
                  ? "border-accent bg-accent-soft text-accent"
                  : "border-border text-foreground hover:border-accent/50"
              }`}
            >
              <input
                id={`emp-${type}`}
                type="radio"
                value={type}
                className="sr-only"
                {...register("employmentType")}
              />
              <Briefcase className="h-4 w-4 shrink-0" />
              <span>{employmentLabels[type]}</span>
            </label>
          ))}
        </div>
        {errors.employmentType && (
          <p className="text-xs text-destructive">{errors.employmentType.message}</p>
        )}
      </div>

      {/* Employer Name (conditional) */}
      {showEmployer && (
        <div className="space-y-2">
          <Label htmlFor="employer-name">Employer / Business Name</Label>
          <div className="relative">
            <Landmark className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="employer-name"
              placeholder="Enter employer or business name"
              className="pl-10"
              hasError={!!errors.employerName}
              {...register("employerName")}
            />
          </div>
          {errors.employerName && (
            <p className="text-xs text-destructive">{errors.employerName.message}</p>
          )}
        </div>
      )}

      <div className="grid gap-5 sm:grid-cols-2">
        {/* Monthly Income */}
        <div className="space-y-2">
          <Label htmlFor="monthly-income">Monthly Income ($)</Label>
          <div className="relative">
            <DollarSign className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="monthly-income"
              type="number"
              placeholder="e.g. 1500"
              className="pl-10"
              hasError={!!errors.monthlyIncome}
              {...register("monthlyIncome", { valueAsNumber: true })}
            />
          </div>
          {errors.monthlyIncome && (
            <p className="text-xs text-destructive">{errors.monthlyIncome.message}</p>
          )}
        </div>

        {/* Other Income */}
        <div className="space-y-2">
          <Label htmlFor="other-income">Other Income ($)</Label>
          <div className="relative">
            <PiggyBank className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="other-income"
              type="number"
              placeholder="e.g. 200"
              className="pl-10"
              hasError={!!errors.otherIncome}
              {...register("otherIncome", { valueAsNumber: true })}
            />
          </div>
          {errors.otherIncome && (
            <p className="text-xs text-destructive">{errors.otherIncome.message}</p>
          )}
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        {/* Monthly Expenses */}
        <div className="space-y-2">
          <Label htmlFor="monthly-expenses">Monthly Expenses ($)</Label>
          <div className="relative">
            <Receipt className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="monthly-expenses"
              type="number"
              placeholder="e.g. 800"
              className="pl-10"
              hasError={!!errors.monthlyExpenses}
              {...register("monthlyExpenses", { valueAsNumber: true })}
            />
          </div>
          {errors.monthlyExpenses && (
            <p className="text-xs text-destructive">{errors.monthlyExpenses.message}</p>
          )}
        </div>

        {/* Existing Loans */}
        <div className="space-y-2">
          <Label htmlFor="existing-loans">Existing Loans ($)</Label>
          <div className="relative">
            <Receipt className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="existing-loans"
              type="number"
              placeholder="e.g. 0"
              className="pl-10"
              hasError={!!errors.existingLoansAmount}
              {...register("existingLoansAmount", { valueAsNumber: true })}
            />
          </div>
          {errors.existingLoansAmount && (
            <p className="text-xs text-destructive">{errors.existingLoansAmount.message}</p>
          )}
        </div>
      </div>
    </div>
  )
}
