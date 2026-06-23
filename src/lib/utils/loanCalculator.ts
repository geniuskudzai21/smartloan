export interface LoanCalculation {
  monthlyPayment: number
  totalPayment: number
  totalInterest: number
  interestRate: number
}

const DEFAULT_ANNUAL_RATE = 12

export function calculateLoan(
  principal: number,
  termMonths: number,
  annualRate: number = DEFAULT_ANNUAL_RATE,
): LoanCalculation {
  if (principal <= 0 || termMonths <= 0) {
    return { monthlyPayment: 0, totalPayment: 0, totalInterest: 0, interestRate: annualRate }
  }

  const monthlyRate = annualRate / 100 / 12
  const factor = Math.pow(1 + monthlyRate, termMonths)
  const monthlyPayment = principal * (monthlyRate * factor) / (factor - 1)
  const totalPayment = monthlyPayment * termMonths
  const totalInterest = totalPayment - principal

  return {
    monthlyPayment: Math.round(monthlyPayment * 100) / 100,
    totalPayment: Math.round(totalPayment * 100) / 100,
    totalInterest: Math.round(totalInterest * 100) / 100,
    interestRate: annualRate,
  }
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount)
}
