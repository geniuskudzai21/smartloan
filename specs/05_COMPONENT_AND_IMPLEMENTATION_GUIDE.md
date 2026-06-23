# AI Smart Banking — Component Architecture & Implementation Guide

---

## 1. Project Structure

```
src/
├── app/                         # Route pages (React Router v6)
│   ├── landing/
│   │   └── LandingPage.tsx
│   ├── auth/
│   │   └── AuthPage.tsx
│   ├── dashboard/               # USER dashboard pages
│   │   ├── DashboardLayout.tsx  # Sidebar shell wrapper
│   │   ├── DashboardHome.tsx
│   │   ├── LoanApplicationPage.tsx
│   │   ├── KYCUploadPage.tsx
│   │   ├── MobileMoneyPage.tsx
│   │   ├── NotificationsPage.tsx
│   │   ├── ProfilePage.tsx
│   │   └── SupportPage.tsx
│   └── admin/                   # ADMIN dashboard pages
│       ├── AdminLayout.tsx
│       ├── AdminHome.tsx
│       ├── ApplicationsListPage.tsx
│       ├── ApplicationDetailPage.tsx
│       ├── KYCReviewPage.tsx
│       ├── AnalyticsPage.tsx
│       └── AdminSettingsPage.tsx
│
├── components/                  # Shared reusable UI
│   ├── ui/                      # Shadcn/ui primitives (auto-generated)
│   ├── layout/
│   │   ├── Sidebar.tsx
│   │   ├── TopBar.tsx
│   │   ├── MobileBottomNav.tsx
│   │   └── PageHeader.tsx
│   ├── common/
│   │   ├── StatusBadge.tsx
│   │   ├── StatCard.tsx
│   │   ├── DataTable.tsx
│   │   ├── EmptyState.tsx
│   │   ├── SkeletonCard.tsx
│   │   ├── ConfirmModal.tsx
│   │   ├── Toast.tsx            # Via Shadcn/ui Toaster
│   │   ├── DocumentUploadCard.tsx
│   │   └── PageTransition.tsx   # Wraps children with fade-slide animation
│   ├── loan/
│   │   ├── LoanApplicationWizard.tsx
│   │   ├── LoanStepPersonal.tsx
│   │   ├── LoanStepDetails.tsx
│   │   ├── LoanStepReview.tsx
│   │   ├── LoanCalculatorPanel.tsx
│   │   └── LoanStatusCard.tsx
│   ├── kyc/
│   │   ├── KYCProgressRing.tsx
│   │   ├── DocumentCard.tsx
│   │   └── DocumentViewer.tsx    # Modal with embedded PDF/image
│   ├── notifications/
│   │   └── NotificationItem.tsx
│   ├── admin/
│   │   ├── AIAssessmentCard.tsx
│   │   ├── CreditScoreGauge.tsx
│   │   ├── OfficerActionPanel.tsx
│   │   └── ApplicationRow.tsx
│   └── charts/
│       ├── ApplicationsLineChart.tsx
│       ├── ApprovalDonutChart.tsx
│       ├── LoanAmountBarChart.tsx
│       └── RepaymentStackedBar.tsx
│
├── hooks/                       # Custom React hooks
│   ├── useAuth.ts
│   ├── useProfile.ts
│   ├── useLoanApplications.ts
│   ├── useKYCDocuments.ts
│   ├── useNotifications.ts
│   ├── useTransactions.ts
│   ├── useAdminStats.ts
│   └── useRealtimeNotifications.ts
│
├── lib/
│   ├── supabase.ts              # Supabase client singleton
│   ├── api/
│   │   ├── applications.ts
│   │   ├── kyc.ts
│   │   ├── notifications.ts
│   │   ├── transactions.ts
│   │   └── admin.ts
│   ├── edge-functions/
│   │   └── invoke.ts            # Typed wrappers for Edge Function calls
│   └── utils/
│       ├── currency.ts          # Format amounts to USD/ZWL
│       ├── dates.ts             # Relative timestamps, date formatting
│       ├── validators.ts        # Zod schemas for all forms
│       └── loanCalculator.ts    # Monthly repayment, total payable calculation
│
├── store/                       # Zustand global state
│   ├── authStore.ts
│   ├── notificationStore.ts
│   └── uiStore.ts               # Sidebar open/close, active page
│
├── types/
│   ├── database.types.ts        # Supabase generated types
│   ├── loan.types.ts
│   ├── kyc.types.ts
│   └── notification.types.ts
│
├── constants/
│   ├── loanPurposes.ts          # Icon + label map for loan purposes
│   ├── documentTypes.ts
│   ├── notificationConfig.ts
│   └── routes.ts
│
├── styles/
│   └── globals.css              # Tailwind directives + CSS variables
│
└── main.tsx
```

---

## 2. Key Component Specifications

### `<StatusBadge status="approved" />`

```
Props: status: application_status | kyc_status | document_status
Renders: colored pill with icon + label
Sizes: sm (text-xs px-2 py-0.5) | md (default) | lg
```

Color + Icon map:
- `approved` / `kyc_successful` → `bg-emerald-100 text-emerald-700` + `CheckCircle2`
- `rejected` → `bg-red-100 text-red-700` + `XCircle`
- `pending` / `draft` → `bg-slate-100 text-slate-600` + `Clock`
- `submitted` / `under_review` → `bg-blue-100 text-blue-700` + `Eye`
- `ai_assessed` → `bg-purple-100 text-purple-700` + `Sparkles`
- `disbursed` → `bg-teal-100 text-teal-700` + `Landmark`
- `payment_overdue` → `bg-amber-100 text-amber-700` + `AlertTriangle`

### `<StatCard title icon value trend />`

```
Props:
  title: string
  icon: LucideIcon
  value: string | number
  trend?: { value: number, direction: 'up'|'down', label: string }
  color?: 'primary' | 'accent' | 'warning' | 'danger' | 'success'
  loading?: boolean
```
- White card, `rounded-xl`, `shadow-sm`, `border border-slate-100`
- Left accent border (3px, color-coded)
- Number animates from 0 to value on mount (use `useCountUp` hook)
- Trend shows green↑ or red↓ percentage badge
- `loading=true` renders skeleton shimmer

### `<CreditScoreGauge score={720} />`

- SVG arc gauge, 0–1000 scale
- Arc fill animates from 0 to score on mount (1.2s ease-out)
- Color zones: `0-399` red → `400-599` amber → `600-799` blue → `800-1000` green
- Score number counts up in center
- Label below: "Excellent" / "Good" / "Fair" / "Poor"

### `<DocumentUploadCard type="national_id" status="uploaded" />`

```
Props:
  documentType: document_type
  currentDoc?: KYCDocument
  onUpload: (file: File) => Promise<void>
  disabled?: boolean
```
States:
1. **Empty** — dashed border box, `UploadCloud` icon, "Drag & drop or click to upload", file type hint
2. **Uploading** — progress bar with percentage, file name
3. **Uploaded/Under Review** — file thumbnail/icon, name, size, amber status badge
4. **Approved** — green border, `CheckCircle2` icon, green badge ✓
5. **Rejected** — red border, rejection reason expandable, "Re-upload" button

### `<LoanApplicationWizard />`

State machine (local): `step: 1 | 2 | 3`  
Progress bar: `(step / 3) * 100`%  
Step content crossfades with opacity + translateY transition.  
"Back" and "Next" buttons. Step 3 shows "Submit".  
All form state held in single `useForm` (React Hook Form + Zod).  
On submit: `api.applications.create(data)` → navigate to confirmation.

### `<AIAssessmentCard assessment />`

```
Props:
  assessment: {
    ai_credit_score: number
    ai_risk_level: risk_level
    ai_recommendation: 'approve' | 'reject' | 'manual_review'
    ai_explanation: string
    ai_assessed_at: string
  } | null
  onRunAssessment: () => Promise<void>
  loading: boolean
```
- If null: shows "Not yet assessed" state + "Run AI Assessment" button with `Sparkles` icon
- If loading: pulse skeleton
- If assessed: full card with gauge, risk badge, recommendation, expandable explanation
- Risk badge `very_high` and `high` pulse with CSS animation to draw attention

---

## 3. Animation Implementation

### Global CSS Keyframes (`globals.css`)
```css
@keyframes fadeSlideUp {
  from { opacity: 0; transform: translateY(16px); }
  to   { opacity: 1; transform: translateY(0); }
}

@keyframes fadeIn {
  from { opacity: 0; }
  to   { opacity: 1; }
}

@keyframes scaleIn {
  from { opacity: 0; transform: scale(0.95); }
  to   { opacity: 1; transform: scale(1); }
}

@keyframes shimmer {
  0%   { background-position: -200% 0; }
  100% { background-position: 200% 0; }
}

@keyframes pulse-ring {
  0%, 100% { box-shadow: 0 0 0 0 rgba(239, 68, 68, 0.4); }
  50%       { box-shadow: 0 0 0 8px rgba(239, 68, 68, 0); }
}

@keyframes countUp {
  /* Handled via JS useCountUp hook, not CSS */
}
```

### Tailwind Classes for Common Animations
```
Page mount:        animate-[fadeSlideUp_0.3s_ease-out_both]
Modal open:        animate-[scaleIn_0.2s_ease-out_both]
Skeleton:          animate-pulse bg-gradient-to-r from-slate-100 via-slate-200 to-slate-100
                   bg-[length:200%_100%] animate-[shimmer_1.5s_infinite]
High risk badge:   animate-[pulse-ring_1.5s_ease-in-out_infinite]
Sidebar item:      transition-all duration-200 ease-in-out
Button hover:      hover:scale-[1.02] active:scale-[0.98] transition-transform duration-150
```

### Staggered Card Grid
```tsx
// Wrap grid items with stagger utility:
{items.map((item, i) => (
  <div
    key={item.id}
    style={{ animationDelay: `${i * 80}ms` }}
    className="animate-[fadeSlideUp_0.3s_ease-out_both] opacity-0"
  >
    <Card data={item} />
  </div>
))}
```

---

## 4. Routing & Auth Guards

### Route setup (React Router v6)
```
<Routes>
  <Route path="/"       element={<LandingPage />} />
  <Route path="/auth"   element={<AuthPage />} />

  {/* Protected: requires auth + role=customer */}
  <Route element={<RequireAuth role="customer" />}>
    <Route path="/dashboard"                element={<DashboardLayout />}>
      <Route index                          element={<DashboardHome />} />
      <Route path="apply"                   element={<LoanApplicationPage />} />
      <Route path="kyc"                     element={<KYCUploadPage />} />
      <Route path="transactions"            element={<MobileMoneyPage />} />
      <Route path="notifications"           element={<NotificationsPage />} />
      <Route path="profile"                 element={<ProfilePage />} />
      <Route path="support"                 element={<SupportPage />} />
    </Route>
  </Route>

  {/* Protected: requires auth + role=admin|loan_officer */}
  <Route element={<RequireAuth role="staff" />}>
    <Route path="/admin"                    element={<AdminLayout />}>
      <Route index                          element={<AdminHome />} />
      <Route path="applications"            element={<ApplicationsListPage />} />
      <Route path="applications/:id"        element={<ApplicationDetailPage />} />
      <Route path="kyc"                     element={<KYCReviewPage />} />
      <Route path="analytics"              element={<AnalyticsPage />} />
      <Route path="settings"               element={<AdminSettingsPage />} />
    </Route>
  </Route>
</Routes>
```

### `<RequireAuth>` guard logic
1. Read session from `useAuth()` (Zustand store)
2. If loading → show `<PageSkeleton />`
3. If no session → redirect to `/auth?redirect={currentPath}`
4. If wrong role → redirect to `/dashboard` or `/admin`
5. Otherwise → render `<Outlet />`

---

## 5. Form Validation Schemas (Zod)

### Loan Application — Step 1
```
employmentType: z.enum([...employmentTypes])
employerName: z.string().min(2).optional()
monthlyIncome: z.number().positive().min(50)
otherIncome: z.number().min(0).default(0)
monthlyExpenses: z.number().min(0).default(0)
existingLoansAmount: z.number().min(0).default(0)
```

### Loan Application — Step 2
```
loanAmount: z.number().positive().min(100).max(50000)
loanPurpose: z.enum([...loanPurposes])
loanPurposeDescription: z.string().max(500).optional()
repaymentPeriodMonths: z.number().int().min(1).max(60)
repaymentFrequency: z.enum(['weekly','bi_weekly','monthly','quarterly'])
hasCollateral: z.boolean().default(false)
collateralDescription: z.string().optional()
collateralValue: z.number().positive().optional()
```

### Register Form
```
firstName: z.string().min(2).max(50)
lastName: z.string().min(2).max(50)
email: z.string().email()
phoneNumber: z.string().regex(/^\+?[0-9]{9,15}$/)
password: z.string().min(8).regex(/(?=.*[A-Z])(?=.*[0-9])/)
confirmPassword: z.string()
  .refine((val) => val === password, 'Passwords do not match')
acceptTerms: z.literal(true)
```

---

## 6. State Management (Zustand)

### `authStore`
```
state: {
  user: User | null
  profile: Profile | null
  session: Session | null
  loading: boolean
}
actions: {
  setSession(session)
  setProfile(profile)
  logout()
}
```

### `notificationStore`
```
state: {
  notifications: Notification[]
  unreadCount: number
}
actions: {
  setNotifications(notifications)
  addNotification(notification)      // from realtime
  markAsRead(id)
  markAllRead()
}
```

### `uiStore`
```
state: {
  sidebarOpen: boolean
  activePath: string
}
actions: {
  toggleSidebar()
  setSidebarOpen(open)
  setActivePath(path)
}
```

---

## 7. Shadcn/ui Components Used

| Shadcn Component | Used For |
|---|---|
| `Button` | All CTA buttons |
| `Input` | Form fields |
| `Select` | Dropdowns (loan purpose, employment) |
| `Slider` | Loan amount, repayment period |
| `Tabs` | Auth page, Profile sections |
| `Dialog` | Confirm modals, document viewer |
| `Sheet` | Mobile sidebar drawer |
| `Badge` | Status chips (base, custom-extended) |
| `Card` | Stat cards, document cards |
| `Progress` | Upload progress, wizard steps |
| `Skeleton` | Loading placeholders |
| `Toaster` + `toast()` | Success/error notifications |
| `Tooltip` | Icon button labels |
| `Separator` | Dividers |
| `Avatar` | User avatars in sidebar/topbar |
| `DropdownMenu` | User menu in TopBar |
| `Accordion` | FAQ on support page |
| `Switch` | Notification preferences |
| `RadioGroup` | Collateral toggle |
| `Textarea` | Notes, descriptions |
| `Table` | Data tables (extended) |

---

## 8. Responsive Layout Rules

### Dashboard Sidebar
- `lg+`: Fixed 260px left sidebar, `ml-[260px]` on main content
- `md`: Collapsible sidebar, toggle via hamburger button in TopBar
- `sm`: Hidden, replaced by bottom-tab-bar (5 icons)

### Bottom Nav (mobile only, `sm` and below)
Icons: `LayoutDashboard` · `FileText` · `ShieldCheck` · `Bell` · `UserCircle`  
Fixed at bottom, `h-16`, white background, border-top, `z-50`.

### Data Tables
- `lg+`: Full column table with all columns visible
- `md`: Hide low-priority columns (`officer_notes`, `reviewed_by`)
- `sm`: Switch to card-list layout (each row becomes a `<Card>`)

### Forms
- `md+`: Two-column grid for related fields (e.g., First Name + Last Name, Income + Expenses)
- `sm`: All fields stack vertically, full width

---

## 9. Development Setup Checklist

```
□ npm create vite@latest . -- --template react-ts
□ npm install tailwindcss @tailwindcss/vite
□ npx shadcn@latest init
□ npm install @supabase/supabase-js
□ npm install react-router-dom
□ npm install zustand
□ npm install react-hook-form @hookform/resolvers zod
□ npm install lucide-react
□ npm install recharts
□ npm install date-fns
□ npx shadcn@latest add button input select card badge dialog sheet tabs
    progress skeleton avatar dropdown-menu tooltip separator accordion
    switch radio-group textarea table slider toaster
□ Set up .env.local with VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY
□ Run Supabase SQL schema (02_SUPABASE_SCHEMA.sql) in Supabase SQL Editor
□ Create Storage buckets (kyc-documents, mobile-money-statements, profile-avatars)
□ Deploy Edge Functions to supabase/functions/
□ Enable Supabase Realtime on notifications table
□ Set up pg_cron for overdue payment check
```

---

## 10. Naming Conventions

| Item | Convention | Example |
|---|---|---|
| Components | PascalCase | `LoanApplicationWizard` |
| Hooks | camelCase + `use` prefix | `useLoanApplications` |
| API functions | camelCase | `createApplication`, `updateKYCStatus` |
| DB tables | snake_case | `loan_applications` |
| Types | PascalCase + suffix | `LoanApplication`, `KYCDocumentType` |
| CSS classes | Tailwind utilities only — no custom class names except keyframes |
| Constants | SCREAMING_SNAKE_CASE | `MAX_LOAN_AMOUNT` |
| Routes | kebab-case | `/dashboard/loan-applications` |
| Zustand stores | camelCase + `Store` | `authStore`, `notificationStore` |
| Edge Functions | kebab-case | `assess-loan-application` |
| Storage paths | `bucket/user_id/type/timestamp_name` | `kyc-documents/abc-123/national_id/1703001200_id.pdf` |
