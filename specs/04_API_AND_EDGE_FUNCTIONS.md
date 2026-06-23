# AI Smart Banking — API & Edge Functions Specification

---

## 1. Overview

All client-side data access goes through the **Supabase JS client** (`@supabase/supabase-js`) using the auto-generated REST/Realtime API backed by RLS policies. Server-side logic that must not expose secrets (Grok API key, notification dispatch, audit writes) is handled by **Supabase Edge Functions** (Deno runtime).

---

## 2. Supabase Client Operations

### 2a. Authentication

| Operation | Method |
|---|---|
| Register | `supabase.auth.signUp({ email, password, options: { data: { first_name, last_name } } })` |
| Login | `supabase.auth.signInWithPassword({ email, password })` |
| Logout | `supabase.auth.signOut()` |
| Get session | `supabase.auth.getSession()` |
| Listen to auth state | `supabase.auth.onAuthStateChange(callback)` |
| Password reset | `supabase.auth.resetPasswordForEmail(email)` |

### 2b. Profiles

| Operation | Query |
|---|---|
| Get own profile | `supabase.from('profiles').select('*').eq('id', userId).single()` |
| Update own profile | `supabase.from('profiles').update(data).eq('id', userId)` |
| List customers (admin) | `supabase.from('profiles').select('*').eq('role', 'customer').order('created_at', { ascending: false })` |
| Upload avatar | `supabase.storage.from('profile-avatars').upload(path, file)` |

### 2c. Loan Applications

| Operation | Query |
|---|---|
| Create draft | `supabase.from('loan_applications').insert({ applicant_id, ...fields }).select().single()` |
| Update draft | `supabase.from('loan_applications').update(fields).eq('id', appId).eq('status', 'draft')` |
| Submit application | `supabase.from('loan_applications').update({ status: 'submitted', submitted_at: new Date() }).eq('id', appId)` |
| Get own applications | `supabase.from('loan_applications').select('*').eq('applicant_id', userId).order('created_at', { ascending: false })` |
| Get all (admin) | `supabase.from('v_application_summary').select('*').order('submitted_at', { ascending: false })` |
| Get single (admin) | `supabase.from('loan_applications').select('*, profiles(*)').eq('id', appId).single()` |
| Approve / Reject | `supabase.from('loan_applications').update({ status, reviewed_by, reviewed_at, officer_notes }).eq('id', appId)` |
| Dashboard stats | `supabase.from('v_dashboard_stats').select('*').single()` |

### 2d. KYC Documents

| Operation | Query |
|---|---|
| Upload document file | `supabase.storage.from('kyc-documents').upload(path, file, { upsert: false })` |
| Insert document record | `supabase.from('kyc_documents').insert({ user_id, document_type, file_name, file_path, file_size_bytes, mime_type })` |
| Get own documents | `supabase.from('kyc_documents').select('*').eq('user_id', userId)` |
| Get pending KYC (admin) | `supabase.from('kyc_documents').select('*, profiles(first_name, last_name, email)').eq('status', 'under_review')` |
| Approve document (admin) | `supabase.from('kyc_documents').update({ status: 'approved', reviewed_by, reviewed_at }).eq('id', docId)` |
| Reject document (admin) | `supabase.from('kyc_documents').update({ status: 'rejected', rejection_reason, reviewed_by, reviewed_at }).eq('id', docId)` |
| Get signed URL | `supabase.storage.from('kyc-documents').createSignedUrl(path, 3600)` |

### 2e. Notifications

| Operation | Query |
|---|---|
| Get own notifications | `supabase.from('notifications').select('*').eq('user_id', userId).order('created_at', { ascending: false })` |
| Unread count | `supabase.from('notifications').select('id', { count: 'exact' }).eq('user_id', userId).eq('is_read', false)` |
| Mark one read | `supabase.from('notifications').update({ is_read: true, read_at: new Date() }).eq('id', notifId)` |
| Mark all read | `supabase.from('notifications').update({ is_read: true, read_at: new Date() }).eq('user_id', userId).eq('is_read', false)` |

**Realtime subscription (unread badge live update):**
```
supabase
  .channel('user-notifications')
  .on('postgres_changes', {
    event: 'INSERT',
    schema: 'public',
    table: 'notifications',
    filter: `user_id=eq.${userId}`
  }, handleNewNotification)
  .subscribe()
```

### 2f. Mobile Money

| Operation | Query |
|---|---|
| Upload statement file | `supabase.storage.from('mobile-money-statements').upload(path, file)` |
| Insert statement record | `supabase.from('mobile_money_statements').insert({ user_id, provider, period_from, period_to, file_name, file_path })` |
| Get transactions | `supabase.from('mobile_money_transactions').select('*').eq('user_id', userId).order('transaction_date', { ascending: false })` |
| Transaction summary | `supabase.rpc('get_transaction_summary', { p_user_id: userId, p_from: from, p_to: to })` |

**RPC function for transaction summary:**
```sql
CREATE OR REPLACE FUNCTION get_transaction_summary(
  p_user_id UUID,
  p_from TIMESTAMPTZ DEFAULT NOW() - INTERVAL '90 days',
  p_to   TIMESTAMPTZ DEFAULT NOW()
)
RETURNS TABLE (
  total_credits NUMERIC,
  total_debits  NUMERIC,
  net_flow      NUMERIC,
  txn_count     BIGINT,
  avg_monthly   NUMERIC
) LANGUAGE sql SECURITY DEFINER AS $$
  SELECT
    SUM(amount) FILTER (WHERE transaction_type IN ('receive', 'deposit')) AS total_credits,
    SUM(amount) FILTER (WHERE transaction_type IN ('send', 'withdraw', 'bill_payment')) AS total_debits,
    SUM(CASE WHEN transaction_type IN ('receive','deposit') THEN amount ELSE -amount END) AS net_flow,
    COUNT(*) AS txn_count,
    SUM(amount) FILTER (WHERE transaction_type IN ('receive','deposit'))
      / GREATEST(EXTRACT(MONTH FROM AGE(p_to, p_from)), 1) AS avg_monthly
  FROM public.mobile_money_transactions
  WHERE user_id = p_user_id
    AND transaction_date BETWEEN p_from AND p_to;
$$;
```

### 2g. Repayments

| Operation | Query |
|---|---|
| Get repayment schedule | `supabase.from('loan_repayments').select('*').eq('application_id', appId).order('due_date')` |
| Get overdue | `supabase.from('loan_repayments').select('*, loan_applications(application_number, profiles(first_name, last_name))').eq('is_overdue', true)` |

---

## 3. Edge Functions

All Edge Functions are deployed to `supabase/functions/` and invoked via `supabase.functions.invoke(name, { body })`. They use the **service role key** (server-side only) and are not exposed to the client.

---

### EF-01: `assess-loan-application`

**Trigger:** Called when a loan officer clicks "Run AI Assessment" on the admin Application Detail page.  
**Invoker:** Admin client → `supabase.functions.invoke('assess-loan-application', { body: { application_id } })`

**Logic:**
1. Fetch application + profile + KYC documents + mobile money transaction summary from DB using service role.
2. Build prompt payload for Grok API including: income, expenses, existing loans, loan amount, purpose, employment, mobile money behaviour (avg monthly credits, net flow, consistency), KYC status.
3. Call Grok API (`https://api.x.ai/v1/chat/completions`) with structured prompt requesting JSON output: `{ credit_score, risk_level, recommendation, explanation }`.
4. Parse response, validate fields.
5. Update `loan_applications` row: `ai_credit_score`, `ai_risk_level`, `ai_recommendation`, `ai_explanation`, `ai_assessed_at`, `status = 'ai_assessed'`.
6. Write to `audit_logs`.
7. Return assessment result to caller.

**Request Body:**
```json
{ "application_id": "uuid" }
```

**Response Body:**
```json
{
  "credit_score": 720,
  "risk_level": "low",
  "recommendation": "approve",
  "explanation": "Applicant demonstrates consistent monthly income..."
}
```

**Error cases:** Application not found, Grok API failure (return 502 with message), already assessed (return cached result).

---

### EF-02: `send-notification`

**Trigger:** Called server-side after loan status change, KYC decision, payment overdue detection.  
**Invoker:** Other Edge Functions or admin actions.

**Logic:**
1. Receive `{ user_id, type, title, body, related_entity_type?, related_entity_id? }`.
2. Insert row into `public.notifications` table.
3. (Optional future) Trigger email via Resend/SendGrid or SMS via Africa's Talking.
4. Supabase Realtime propagates the insert to the connected client automatically.

**Request Body:**
```json
{
  "user_id": "uuid",
  "type": "loan_approved",
  "title": "Your loan has been approved!",
  "body": "Congratulations! Your loan of $2,500 (LOAN-2024-000042) has been approved.",
  "related_entity_type": "loan_application",
  "related_entity_id": "uuid"
}
```

---

### EF-03: `update-loan-status`

**Trigger:** Admin approves or rejects a loan application.  
**Invoker:** `supabase.functions.invoke('update-loan-status', { body: { application_id, status, officer_notes, reviewed_by } })`

**Logic:**
1. Validate `status` ∈ `['approved', 'rejected']`.
2. Update `loan_applications`: `status`, `reviewed_by`, `reviewed_at`, `officer_notes`.
3. If `approved`: generate repayment schedule rows in `loan_repayments` (calculated from amount, interest rate, period, frequency).
4. Call `send-notification` Edge Function with appropriate message.
5. Write to `audit_logs`.
6. Return updated application.

**Repayment Schedule Generation:**
- Use flat-rate or reducing-balance interest method (config flag).
- Insert one row per repayment period with `due_date`, `amount_due`, `principal`, `interest`.

---

### EF-04: `check-overdue-payments`

**Trigger:** Scheduled via Supabase `pg_cron` — runs daily at 08:00 UTC.

**Setup (pg_cron):**
```sql
SELECT cron.schedule(
  'check-overdue-daily',
  '0 8 * * *',
  $$SELECT net.http_post(
      url := 'https://<project>.supabase.co/functions/v1/check-overdue-payments',
      headers := '{"Authorization": "Bearer <SERVICE_ROLE_KEY>"}'::jsonb
  )$$
);
```

**Logic:**
1. Query `loan_repayments` where `due_date < NOW()::DATE AND is_paid = FALSE AND is_overdue = FALSE`.
2. Batch-update those rows: `is_overdue = TRUE`.
3. For each overdue repayment, call `send-notification` for the applicant with type `payment_overdue`.
4. Write overdue events to `audit_logs`.
5. Return count of overdue records processed.

---

### EF-05: `parse-mobile-money-statement`

**Trigger:** After user uploads a mobile money statement file.  
**Invoker:** `supabase.functions.invoke('parse-mobile-money-statement', { body: { statement_id } })`

**Logic:**
1. Fetch statement record from DB to get `file_path` and `provider`.
2. Download file from Supabase Storage using service role.
3. For CSV: parse rows into transaction objects using provider-specific column mappings.
4. For PDF: (future) call a PDF-to-text service, then parse.
5. Insert parsed transactions into `mobile_money_transactions` linking `statement_id`.
6. Update `mobile_money_statements`: `is_parsed = TRUE`, `transaction_count`, `parsed_at`.
7. Return `{ transactions_inserted: N }`.

**Provider Column Mappings (CSV):**

| Provider | Date Col | Amount Col | Type Col | Balance Col |
|---|---|---|---|---|
| EcoCash | `Date` | `Amount` | `Transaction Type` | `Balance` |
| OneMoney | `TransDate` | `Debit`/`Credit` | `Description` | `Closing Balance` |
| InnBucks | `Date` | `Amount` | `Type` | `RunningBalance` |

---

## 4. Grok API Integration

**Endpoint:** `https://api.x.ai/v1/chat/completions`  
**Model:** `grok-beta` (or latest available)  
**Auth:** `Authorization: Bearer ${GROK_API_KEY}` (server-side only in Edge Function)

**System Prompt Template:**
```
You are an expert credit risk analyst for a microfinance institution in Zimbabwe.
Evaluate the following loan applicant data and return ONLY a valid JSON object with these exact keys:
{
  "credit_score": <integer 0-1000>,
  "risk_level": <"low"|"medium"|"high"|"very_high">,
  "recommendation": <"approve"|"reject"|"manual_review">,
  "explanation": <string, 2-4 sentences explaining the key factors>
}

Scoring guide:
- 800-1000: Excellent credit, low risk
- 600-799:  Good credit, medium-low risk
- 400-599:  Fair credit, medium-high risk
- 0-399:    Poor credit, high/very high risk

Consider: debt-to-income ratio, income stability, loan-to-income ratio, KYC completeness,
mobile money behaviour consistency, and stated loan purpose viability.
```

**User Message Template:**
```
APPLICANT DATA:
- Employment: {employment_type} at {employer_name}, {job_title}
- Monthly Income: ${monthly_income}
- Other Income: ${other_income}
- Monthly Expenses: ${monthly_expenses}
- Existing Loan Obligations: ${existing_loans_amount}
- Loan Requested: ${loan_amount} for {repayment_period_months} months
- Loan Purpose: {loan_purpose} — {loan_purpose_description}
- Has Collateral: {has_collateral} ({collateral_description}, value: ${collateral_value})
- KYC Status: {kyc_status}
- Mobile Money (last 90 days): Credits=${total_credits}, Debits=${total_debits}, Avg Monthly=${avg_monthly}, Transactions=${txn_count}
- Debt-to-Income Ratio: {calculated_dti}%
- Loan-to-Income Ratio: {calculated_lti}%
```

---

## 5. Storage Bucket Configuration

| Bucket | Privacy | Max Size | Allowed MIME |
|---|---|---|---|
| `kyc-documents` | Private | 10 MB | `application/pdf`, `image/jpeg`, `image/png` |
| `mobile-money-statements` | Private | 20 MB | `application/pdf`, `text/csv`, `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet` |
| `profile-avatars` | Public | 2 MB | `image/jpeg`, `image/png`, `image/webp` |

**File path conventions:**
- KYC: `kyc-documents/{user_id}/{document_type}/{timestamp}_{filename}`
- Statements: `mobile-money-statements/{user_id}/{timestamp}_{filename}`
- Avatars: `profile-avatars/{user_id}/avatar.{ext}`
