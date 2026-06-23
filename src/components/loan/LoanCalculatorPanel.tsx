import type { Control } from "react-hook-form"
import { useWatch } from "react-hook-form"
import { Calculator, TrendingUp, Banknote, Percent } from "lucide-react"
import { calculateLoan, formatCurrency } from "@/lib/utils/loanCalculator"
import type { LoanFormData } from "@/lib/utils/validators"

interface LoanCalculatorPanelProps {
  control: Control<LoanFormData>
}

export function LoanCalculatorPanel({ control }: LoanCalculatorPanelProps) {
  const loanAmount = useWatch({ control, name: "loanAmount" })
  const repaymentPeriodMonths = useWatch({ control, name: "repaymentPeriodMonths" })

  const calc = calculateLoan(loanAmount || 0, repaymentPeriodMonths || 1)

  return (
    <div className="sticky top-24 rounded-xl border border-border bg-card shadow-sm">
      <div className="border-b border-border p-4">
        <div className="flex items-center gap-2">
          <Calculator className="h-5 w-5 text-accent" />
          <h3 className="font-semibold text-foreground">Loan Calculator</h3>
        </div>
      </div>

      <div className="space-y-5 p-4">
        <div>
          <div className="mb-1 flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Loan Amount</span>
            <span className="font-medium text-foreground">
              {formatCurrency(loanAmount || 0)}
            </span>
          </div>
          <div className="h-2 rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-accent transition-all duration-300"
              style={{ width: `${Math.min(((loanAmount || 0) / 50000) * 100, 100)}%` }}
            />
          </div>
        </div>

        <div>
          <div className="mb-1 flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Repayment Period</span>
            <span className="font-medium text-foreground">
              {repaymentPeriodMonths || 0} months
            </span>
          </div>
          <div className="h-2 rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-accent transition-all duration-300"
              style={{ width: `${Math.min(((repaymentPeriodMonths || 0) / 60) * 100, 100)}%` }}
            />
          </div>
        </div>

        <div className="border-t border-border pt-4">
          <div className="mb-1 flex items-center justify-between text-sm">
            <div className="flex items-center gap-1.5 text-muted-foreground">
              <Percent className="h-3.5 w-3.5" />
              Interest Rate
            </div>
            <span className="font-medium text-foreground">{calc.interestRate}% APR</span>
          </div>
        </div>

        <div className="space-y-3 rounded-lg bg-accent-soft p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <Banknote className="h-4 w-4 text-accent" />
              Monthly Payment
            </div>
            <span className="text-lg font-bold text-accent">
              {formatCurrency(calc.monthlyPayment)}
            </span>
          </div>

          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Total Payable</span>
            <span className="font-medium text-foreground">
              {formatCurrency(calc.totalPayment)}
            </span>
          </div>

          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center gap-1.5 text-muted-foreground">
              <TrendingUp className="h-3.5 w-3.5" />
              Total Interest
            </div>
            <span className="font-medium text-warning">
              {formatCurrency(calc.totalInterest)}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
