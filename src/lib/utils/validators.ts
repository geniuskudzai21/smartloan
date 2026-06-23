import { z } from "zod"

export const registerSchema = z
  .object({
    firstName: z.string().min(2).max(50),
    lastName: z.string().min(2).max(50),
    email: z.string().email(),
    phoneNumber: z.string().regex(/^\+?[0-9]{9,15}$/, "Invalid phone number"),
    password: z
      .string()
      .min(8)
      .regex(
        /(?=.*[A-Z])(?=.*[0-9])/,
        "Password must contain at least one uppercase letter and one number",
      ),
    confirmPassword: z.string(),
    acceptTerms: z
      .boolean()
      .refine((v) => v === true, "You must accept the terms"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  })

export type RegisterFormData = z.infer<typeof registerSchema>

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1, "Password is required"),
})

export type LoginFormData = z.infer<typeof loginSchema>

export const EMPLOYMENT_TYPES = [
  "employed",
  "self-employed",
  "unemployed",
  "retired",
  "student",
] as const

export const LOAN_PURPOSES = [
  "debt_consolidation",
  "home_improvement",
  "education",
  "medical",
  "business",
  "vehicle",
  "wedding",
  "travel",
  "emergency",
  "other",
] as const

export const REPAYMENT_FREQUENCIES = [
  "weekly",
  "bi_weekly",
  "monthly",
  "quarterly",
] as const

export const loanStep1Schema = z.object({
  employmentType: z.enum(EMPLOYMENT_TYPES, { message: "Select your employment type" }),
  employerName: z.string().min(2).optional(),
  monthlyIncome: z.coerce.number().positive("Must be positive").min(50, "Minimum is 50"),
  otherIncome: z.coerce.number().min(0).default(0),
  monthlyExpenses: z.coerce.number().min(0).default(0),
  existingLoansAmount: z.coerce.number().min(0).default(0),
})

export const loanStep2Schema = z.object({
  loanAmount: z.coerce.number().positive().min(100, "Minimum loan is 100").max(50000, "Maximum loan is 50,000"),
  loanPurpose: z.enum(LOAN_PURPOSES, { message: "Select a loan purpose" }),
  loanPurposeDescription: z.string().max(500).optional(),
  repaymentPeriodMonths: z.coerce.number().int().min(1, "Minimum 1 month").max(60, "Maximum 60 months"),
  repaymentFrequency: z.enum(REPAYMENT_FREQUENCIES, { message: "Select repayment frequency" }),
  hasCollateral: z.boolean().default(false),
  collateralDescription: z.string().optional(),
  collateralValue: z.coerce.number().positive("Must be positive").optional(),
})

export type LoanStep1Data = z.infer<typeof loanStep1Schema>
export type LoanStep2Data = z.infer<typeof loanStep2Schema>

export interface LoanFormData extends LoanStep1Data, LoanStep2Data {}
