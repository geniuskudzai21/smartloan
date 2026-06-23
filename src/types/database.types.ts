export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: Profile
        Insert: Partial<Profile>
        Update: Partial<Profile>
      }
      loan_applications: {
        Row: LoanApplication
        Insert: Partial<LoanApplication>
        Update: Partial<LoanApplication>
      }
      kyc_documents: {
        Row: KYCDocument
        Insert: Partial<KYCDocument>
        Update: Partial<KYCDocument>
      }
      notifications: {
        Row: Notification
        Insert: Partial<Notification>
        Update: Partial<Notification>
      }
      mobile_money_statements: {
        Row: MobileMoneyStatement
        Insert: Partial<MobileMoneyStatement>
        Update: Partial<MobileMoneyStatement>
      }
      mobile_money_transactions: {
        Row: MobileMoneyTransaction
        Insert: Partial<MobileMoneyTransaction>
        Update: Partial<MobileMoneyTransaction>
      }
      loan_repayments: {
        Row: LoanRepayment
        Insert: Partial<LoanRepayment>
        Update: Partial<LoanRepayment>
      }
      support_tickets: {
        Row: SupportTicket
        Insert: Partial<SupportTicket>
        Update: Partial<SupportTicket>
      }
      ticket_messages: {
        Row: TicketMessage
        Insert: Partial<TicketMessage>
        Update: Partial<TicketMessage>
      }
      audit_logs: {
        Row: AuditLog
        Insert: Partial<AuditLog>
        Update: Partial<AuditLog>
      }
    }
    Views: {
      v_application_summary: {
        Row: ApplicationSummary
      }
      v_dashboard_stats: {
        Row: DashboardStats
      }
    }
    Functions: {
      get_transaction_summary: {
        Args: { p_user_id: string; p_from?: string; p_to?: string }
        Returns: TransactionSummary
      }
    }
  }
}

export type Profile = {
  id: string
  first_name: string | null
  last_name: string | null
  email: string | null
  phone_number: string | null
  role: "customer" | "admin" | "loan_officer"
  avatar_url: string | null
  date_of_birth: string | null
  gender: string | null
  address_line1: string | null
  address_line2: string | null
  city: string | null
  country: string | null
  postal_code: string | null
  notification_preferences: Record<string, boolean> | null
  is_active: boolean | null
  created_at: string
  updated_at: string
}

export type AuditLog = {
  id: string
  actor_id: string
  action: string
  entity_type: string
  entity_id: string
  old_values: Record<string, unknown> | null
  new_values: Record<string, unknown> | null
  ip_address: string | null
  created_at: string
}

/*
  SQL migrations needed:
  ALTER TABLE profiles ADD COLUMN IF NOT EXISTS date_of_birth DATE;
  ALTER TABLE profiles ADD COLUMN IF NOT EXISTS gender TEXT;
  ALTER TABLE profiles ADD COLUMN IF NOT EXISTS address_line1 TEXT;
  ALTER TABLE profiles ADD COLUMN IF NOT EXISTS address_line2 TEXT;
  ALTER TABLE profiles ADD COLUMN IF NOT EXISTS city TEXT;
  ALTER TABLE profiles ADD COLUMN IF NOT EXISTS country TEXT;
  ALTER TABLE profiles ADD COLUMN IF NOT EXISTS postal_code TEXT;
  ALTER TABLE profiles ADD COLUMN IF NOT EXISTS notification_preferences JSONB DEFAULT '{}';
*/

export type LoanApplication = {
  id: string
  applicant_id: string
  application_number: string | null
  status: ApplicationStatus
  employment_type: string | null
  employer_name: string | null
  job_title: string | null
  monthly_income: number | null
  other_income: number | null
  monthly_expenses: number | null
  existing_loans_amount: number | null
  loan_amount: number | null
  loan_purpose: string | null
  loan_purpose_description: string | null
  repayment_period_months: number | null
  repayment_frequency: string | null
  has_collateral: boolean | null
  collateral_description: string | null
  collateral_value: number | null
  ai_credit_score: number | null
  ai_risk_level: RiskLevel | null
  ai_recommendation: string | null
  ai_explanation: string | null
  ai_assessed_at: string | null
  reviewed_by: string | null
  reviewed_at: string | null
  officer_notes: string | null
  submitted_at: string | null
  created_at: string
  updated_at: string
}

export type KYCDocument = {
  id: string
  user_id: string
  document_type: DocumentType
  file_name: string
  file_path: string
  file_size_bytes: number
  mime_type: string
  status: KYCStatus
  rejection_reason: string | null
  reviewed_by: string | null
  reviewed_at: string | null
  created_at: string
  updated_at: string
}

export type SupportTicket = {
  id: string
  user_id: string
  subject: string
  category: "loan_applications" | "kyc" | "repayments" | "account" | "technical"
  description: string
  attachment_url: string | null
  status: "open" | "in_progress" | "resolved" | "closed"
  created_at: string
  updated_at: string
}

export type TicketMessage = {
  id: string
  ticket_id: string
  user_id: string
  message: string
  is_staff: boolean
  created_at: string
}

export type Notification = {
  id: string
  user_id: string
  type: string
  title: string
  body: string
  is_read: boolean
  read_at: string | null
  related_entity_type: string | null
  related_entity_id: string | null
  created_at: string
}

export type MobileMoneyStatement = {
  id: string
  user_id: string
  provider: string
  period_from: string | null
  period_to: string | null
  file_name: string
  file_path: string
  is_parsed: boolean
  transaction_count: number | null
  parsed_at: string | null
  created_at: string
}

export type MobileMoneyTransaction = {
  id: string
  statement_id: string | null
  user_id: string
  transaction_date: string
  amount: number
  transaction_type: string
  description: string | null
  balance: number | null
  created_at: string
}

export type LoanRepayment = {
  id: string
  application_id: string
  due_date: string
  amount_due: number
  principal: number
  interest: number
  is_paid: boolean
  is_overdue: boolean
  paid_at: string | null
  created_at: string
}

export type ApplicationSummary = {
  id: string
  application_number: string | null
  applicant_id: string
  first_name: string | null
  last_name: string | null
  email: string | null
  loan_amount: number | null
  loan_purpose: string | null
  status: ApplicationStatus
  submitted_at: string | null
  ai_credit_score: number | null
  ai_risk_level: RiskLevel | null
  reviewed_by: string | null
}

export type DashboardStats = {
  total_applications: number
  pending_review: number
  approved: number
  rejected: number
  total_disbursed: number
  overdue_count: number
}

export type TransactionSummary = {
  total_credits: number
  total_debits: number
  net_flow: number
  txn_count: number
  avg_monthly: number
}

export type ApplicationStatus =
  | "draft"
  | "submitted"
  | "under_review"
  | "ai_assessed"
  | "approved"
  | "rejected"
  | "disbursed"

export type KYCStatus =
  | "pending"
  | "under_review"
  | "approved"
  | "rejected"

export type DocumentType =
  | "national_id"
  | "passport"
  | "proof_of_residence"
  | "pay_slip"
  | "bank_statement"
  | "utility_bill"
  | "business_license"
  | "other"

export type RiskLevel = "low" | "medium" | "high" | "very_high"
