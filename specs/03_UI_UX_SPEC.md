# AI Smart Banking — UI / UX Specification

---

## 1. LANDING PAGE (`/`)

### Layout
Full-viewport hero. Dark navy background (`#1E3A5F`) with a subtle geometric mesh SVG overlay (animated slow drift). No navbar — floating pill button top-right for Login.

### Elements

| Element | Detail |
|---|---|
| Logo | `Landmark` icon (Lucide) + "AI Smart Banking" wordmark in white |
| H1 | `"AI Smart Banking"` — 56px bold, white, fade-in-up on mount |
| Paragraph | `"Experience a modern AI-powered banking platform with intelligent loan assessment, KYC verification, smart contract tracking, mobile money analytics, credit bureau integration and customer financial monitoring."` — 18px, `text-slate-300`, max-width 640px, fade-in-up delay 150ms |
| CTA Button | `"Get Started"` — `accent` green fill, white text, `rounded-full`, `px-8 py-4`, hover scale-up + glow shadow, fade-in-up delay 300ms |
| Feature chips | 3 animated chips below CTA: `✦ AI Credit Scoring` · `✦ KYC Verified` · `✦ Instant Decisions` — slide-in staggered |
| Background accent | Soft radial gradient blob, accent teal, `opacity-10`, slow pulse animation |

### Animation Sequence
1. Logo fades in (0ms)
2. H1 slides up (100ms)
3. Paragraph slides up (250ms)
4. Button bounces in (400ms)
5. Feature chips stagger in (500ms, 80ms each)

---

## 2. AUTH PAGE (`/auth`)

### Layout
Split screen on `lg+`: left = brand panel (primary blue gradient + tagline + icon), right = form card.  
Single centered card on `sm/md`.

### Tabs
`Login` / `Register` — animated underline tab indicator, content crossfade on switch.

### Login Form Fields
- Email (`Mail` icon)
- Password (`Lock` icon) + show/hide toggle (`Eye` / `EyeOff`)
- "Forgot password?" link
- Submit button: `"Sign In"` — full width, accent color
- Divider: `"or continue with"`
- Google OAuth button (optional, if enabled)

### Register Form Fields
- First Name + Last Name (side by side on `md+`)
- Email (`Mail`)
- Phone Number (`Phone`)
- Password + Confirm Password
- Role selector: `Customer` (default, hidden — pre-selected)
- Terms & Privacy checkbox
- Submit: `"Create Account"` — full width, accent

### Validation
- Inline error messages below each field (red text, `XCircle` icon)
- Success state: green border + `CheckCircle2` icon
- Loading: spinner replaces button text

---

## 3. USER DASHBOARD (`/dashboard`)

### Shell Layout

```
┌─────────────────────────────────────────────────────────┐
│  SIDEBAR (fixed, 260px)     │  MAIN CONTENT AREA        │
│                             │                           │
│  [Logo]  AI Smart Banking   │  [Top Bar]                │
│                             │  [Page Content]           │
│  ─── MENU ───               │                           │
│  Dashboard Home             │                           │
│  Apply for Loan             │                           │
│  KYC & Documents            │                           │
│  Mobile Money               │                           │
│  Notifications    [badge]   │                           │
│  Profile & Settings         │                           │
│  Support & Help             │                           │
│                             │                           │
│  ─── bottom ───             │                           │
│  [Avatar] John Doe          │                           │
│  Logout                     │                           │
└─────────────────────────────────────────────────────────┘
```

**Mobile:** Sidebar collapses to bottom navigation bar (5 icons max: Home, Apply, KYC, Notifications, Profile). Hamburger opens drawer for full menu.

### Top Bar
- Page title (dynamic)
- `Bell` notification icon with unread badge count (red dot, pulse animation)
- User avatar + name dropdown (Profile / Logout)
- Search bar (collapses to icon on mobile)

### Sidebar Active State
Left accent border (`accent` color) + light `accent-soft` background fill + icon in `accent` color.

---

## 3a. USER HOME (Dashboard Overview)

### Stat Cards (2×2 grid on `md`, 1×4 on `lg`)

| Card | Icon | Color |
|---|---|---|
| My Applications | `FileText` | Primary blue |
| Active Loan | `Landmark` | Accent teal |
| Next Payment | `Clock` | Warning amber |
| KYC Status | `ShieldCheck` | Success green or danger red |

Each card: white background, subtle left-border accent, count-up number animation on mount.

### Recent Applications Table
Columns: Application #, Amount, Purpose, Status badge, Date, Action button  
Status badges: colored pills (`approved`=green, `rejected`=red, `pending`=amber, `under_review`=blue)

### Quick Action Buttons
`+ Apply for Loan` · `Upload Documents` · `View Repayments`

---

## 3b. LOAN APPLICATION FORM (`/dashboard/apply`)

### Step Wizard (3 steps with animated progress bar)

**Step 1 — Personal & Employment**
- Employment Type (Select with icons)
- Employer Name, Job Title
- Monthly Income (currency input)
- Other Income, Monthly Expenses, Existing Loan Amounts

**Step 2 — Loan Details**
- Loan Amount (slider + manual input, min $100 max $50,000)
- Loan Purpose (icon grid selector — 8 tiles)
- Purpose Description (textarea)
- Repayment Period (slider, 1–60 months)
- Repayment Frequency (toggle: Weekly / Monthly / Quarterly)
- Collateral toggle — reveals fields if YES

**Step 3 — Review & Submit**
- Summary card with all filled data
- Loan repayment estimate (monthly amount, total payable)
- Terms & conditions checkbox
- `"Submit Application"` button

### Progress Bar
Animated fill bar + step dots (✓ completed, active pulsing ring, inactive grey)

### Loan Calculator (sidebar panel)
Updates live as user changes amount/period:
- Estimated monthly repayment
- Total interest
- Total repayable

---

## 3c. KYC & DOCUMENTS (`/dashboard/kyc`)

### Layout
KYC progress header (progress ring showing % complete) + document grid.

### Document Upload Cards (5 cards)

| Document | Icon | Required |
|---|---|---|
| National ID | `CreditCard` | Yes |
| Payslip | `Receipt` | Yes |
| Utility Bill | `Zap` | Yes |
| Insurance Documents | `Shield` | Optional |
| Bank Statements | `Landmark` | Yes |

Each card shows:
- Upload zone (dashed border, `UploadCloud` icon, drag & drop)
- Uploaded file name + size if uploaded
- Status badge (Uploaded / Under Review / Approved ✓ / Rejected ✗)
- Rejection reason if rejected (expandable)
- Re-upload button if rejected

### Upload Flow
Drag-and-drop OR click-to-browse → file preview thumbnail → confirm upload button → progress bar during upload → success/error toast.

---

## 3d. MOBILE MONEY & TRANSACTIONS (`/dashboard/transactions`)

### Statement Upload
Upload zone for mobile money statement (PDF/CSV) — same card style as KYC.  
Provider selector: EcoCash · OneMoney · InnBucks · Other  
Date range picker for statement period.

### Transaction History Table
Filters: Date range · Transaction type · Amount range · Provider  
Columns: Date, Type (icon + label), Description, Amount (green=credit, red=debit), Balance  
Pagination with `ChevronLeft` / `ChevronRight`  
Summary row at top: Total Credits / Total Debits / Net Flow (stat mini-cards)

---

## 3e. NOTIFICATION CENTRE (`/dashboard/notifications`)

### Notification Types & Icons

| Type | Icon | Accent |
|---|---|---|
| Loan Approved | `CheckCircle2` | Green |
| Loan Declined | `XCircle` | Red |
| Payment Overdue | `AlertTriangle` | Amber |
| Document Rejected | `FileX` | Red |
| KYC Successful | `ShieldCheck` | Green |
| New Loan Offer | `Sparkles` | Teal |

### Layout
List of notification cards, newest first.  
Unread: white card with left teal border + light blue background tint.  
Read: muted grey background.  
Each card: icon · title · body · relative timestamp (`2 hours ago`)  
`"Mark all as read"` button top-right.  
Click notification → navigate to relevant entity.

---

## 3f. PROFILE & ACCOUNT SETTINGS (`/dashboard/profile`)

### Sections (tabbed)
1. **Personal Info** — edit name, phone, DOB, gender, address — Save button
2. **Security** — change password, 2FA toggle (future), active sessions
3. **Preferences** — notification preferences (toggles per notification type), language
4. **Danger Zone** — delete account (confirmation modal with typed consent)

---

## 3g. SUPPORT & HELP (`/dashboard/support`)

### Layout
Two-column on `lg`: left = FAQs accordion, right = ticket form / chat.

### FAQ Categories
Quick-access chips: `Loan Applications` · `KYC` · `Repayments` · `Account` · `Technical`

### Raise a Ticket Form
- Subject, Category (select), Priority, Description (textarea)
- File attachment (optional)
- Submit button

### My Tickets Table
Columns: Ticket #, Subject, Status badge, Created, Last Update, View button

---

## 4. ADMIN DASHBOARD (`/admin`)

### Admin Sidebar Items

| Item | Icon |
|---|---|
| Overview | `LayoutDashboard` |
| Applications | `FileText` |
| KYC Review | `ShieldCheck` |
| Loan Management | `Landmark` |
| Analytics | `BarChart3` |
| Customers | `Users` |
| Notifications | `Bell` |
| Audit Logs | `ScrollText` |
| Settings | `Settings2` |

### Admin Home Stats (animated count-up)
- Total Applications
- Pending Review
- Approved This Month
- Rejected This Month
- Total Disbursed Amount
- Average Credit Score

Displayed as: 3×2 stat grid on `lg`, 2×3 on `md`, stacked on `sm`.

### Applications Table (full-featured)
Filters: Status · Risk Level · Date Range · Loan Amount Range · Search by name/ID  
Columns: App #, Applicant, Amount, Purpose, AI Score (color-coded), Risk, Status badge, Submitted, Assigned To, Actions  
Row click → Application Detail page  
Bulk actions: Assign to officer, Export CSV

### Application Detail Page
Split panel:
- Left (60%): Applicant info, employment, loan details, document links
- Right (40%): AI Assessment card (credit score ring, risk badge, recommendation, explanation) + Officer Action card (Approve / Reject + notes textarea)

AI Assessment card design:
- Large circular score gauge (0-1000 scale, arc fills with color: green=700+, amber=500-699, red=<500)
- Risk level badge (pulsing border on HIGH/VERY HIGH)
- Recommendation chip
- Expandable explanation text
- "Run AI Assessment" button if not yet assessed (calls Edge Function → Grok API)

### KYC Review Queue
Table of pending KYC applications.  
Click row → Document viewer modal (embedded PDF/image viewer) + Approve / Reject per document + KYC status update.

### Analytics Page
Charts (use Recharts):
- Applications over time (line chart)
- Approval vs Rejection rate (donut chart)
- Loan amount distribution (bar chart)
- Risk level breakdown (pie chart)
- Repayment performance (stacked bar: on-time vs overdue)
- Credit score distribution (histogram)

All charts: animated on mount (draw animation).

---

## 5. SHARED COMPONENTS

### Status Badge
```
Approved   → green background, green text, CheckCircle2 icon
Rejected   → red background, red text, XCircle icon
Pending    → amber background, amber text, Clock icon
Under Review → blue background, blue text, Eye icon
Draft      → grey background, grey text, Edit3 icon
```

### Empty State
`SearchX` or `FileQuestion` icon (64px, muted), heading, sub-text, optional CTA button.  
Used in: no applications, no notifications, no transactions.

### Skeleton Loaders
Pulse shimmer placeholders matching the shape of cards, tables, and stat blocks.  
Shown during async data fetches.

### Toast Notifications
Top-right, slide-in from right, auto-dismiss 4s.  
Success: green left border + `CheckCircle2`  
Error: red left border + `AlertCircle`  
Info: blue left border + `Info`  
Warning: amber left border + `AlertTriangle`

### Confirmation Modal
Used for: approve/reject loan, delete account, reject KYC.  
Scale + fade animation. Destructive actions: red confirm button.

### Data Table (reusable)
Sortable columns (click header), pagination, items-per-page selector, CSV export button, search input.
