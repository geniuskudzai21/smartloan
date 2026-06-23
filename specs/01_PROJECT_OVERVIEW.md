# AI Smart Banking — Project Overview & Architecture Spec

## 1. Project Identity

**Name:** AI Smart Banking  
**Tagline:** Intelligent loan assessment, KYC verification, and customer financial monitoring  
**Target Users:** Microfinance institutions, SACCOs, credit unions, digital lenders  
**Tech Stack:** React · TypeScript · Tailwind CSS · Shadcn/ui · Supabase · Grok API · Lucide React

---

## 2. Color System

| Token | Hex | Usage |
|---|---|---|
| `primary` | `#1E3A5F` | Sidebar, primary buttons, headings |
| `primary-light` | `#2D5F9E` | Hover states, active nav items |
| `accent` | `#00C2A8` | CTAs, badges, success states |
| `accent-soft` | `#E6FAF8` | Accent backgrounds, chips |
| `warning` | `#F59E0B` | Pending / in-review states |
| `danger` | `#EF4444` | Rejected, overdue, error states |
| `success` | `#10B981` | Approved, KYC passed states |
| `surface` | `#F8FAFC` | Page background |
| `card` | `#FFFFFF` | Card backgrounds |
| `border` | `#E2E8F0` | Dividers, input borders |
| `text-primary` | `#0F172A` | Body copy |
| `text-muted` | `#64748B` | Labels, secondary text |

**Font:** Inter (system fallback: sans-serif)  
**Border radius:** `rounded-xl` (cards), `rounded-lg` (inputs/buttons), `rounded-full` (badges/avatars)

---

## 3. Animation Conventions

| Interaction | Animation |
|---|---|
| Page transitions | Fade + slide-up (`opacity 0→1`, `translateY 12px→0`, 300ms ease-out) |
| Sidebar open/close | Slide-in from left, 250ms ease-in-out |
| Card mount | Staggered fade-in (each card +80ms delay) |
| Button hover | Scale `1 → 1.02`, shadow lift, 150ms |
| Modal open | Scale `0.95 → 1` + fade, 200ms |
| Skeleton loaders | Pulse shimmer on all async data blocks |
| Notification toast | Slide-in from top-right, auto-dismiss 4s |
| Status badge change | Color crossfade 300ms |
| Number counters (dashboard stats) | Count-up animation on mount |

Use `transition-all duration-200 ease-in-out` as the global Tailwind transition base.  
Use `framer-motion` or CSS keyframes — document chosen library in `TECH_STACK.md`.

---

## 4. Application Flow

```
Landing Page (Welcome)
    │
    └─► Auth Page (Login / Register)
            │
            ├─► User Dashboard
            │       ├── Loan Application Form
            │       ├── KYC & Documents Upload
            │       ├── Mobile Money & Transaction History
            │       ├── Notification Centre
            │       └── Profile & Account Settings / Support
            │
            └─► Admin Dashboard
                    ├── Applications Overview
                    ├── Application Detail + AI Credit Assessment
                    ├── Loan Management (Approve / Reject)
                    ├── KYC Review Queue
                    ├── Analytics & Reporting
                    └── Admin Settings
```

---

## 5. Route Map

| Path | Component | Auth |
|---|---|---|
| `/` | `LandingPage` | Public |
| `/auth` | `AuthPage` | Public |
| `/dashboard` | `UserDashboard` | User |
| `/dashboard/apply` | `LoanApplicationForm` | User |
| `/dashboard/kyc` | `KYCUpload` | User |
| `/dashboard/transactions` | `MobileMoneyHistory` | User |
| `/dashboard/notifications` | `NotificationCentre` | User |
| `/dashboard/profile` | `ProfileSettings` | User |
| `/dashboard/support` | `SupportHelp` | User |
| `/admin` | `AdminDashboard` | Admin |
| `/admin/applications` | `ApplicationsList` | Admin |
| `/admin/applications/:id` | `ApplicationDetail` | Admin |
| `/admin/kyc` | `KYCReviewQueue` | Admin |
| `/admin/analytics` | `Analytics` | Admin |
| `/admin/settings` | `AdminSettings` | Admin |

---

## 6. Responsiveness Breakpoints

| Breakpoint | Width | Layout |
|---|---|---|
| `sm` | 640px | Single column, stacked sidebar (drawer) |
| `md` | 768px | Two-column layouts unlock |
| `lg` | 1024px | Sidebar fixed, full dashboard grid |
| `xl` | 1280px | Wider content panels, expanded tables |

Sidebar collapses to bottom-nav on mobile (`sm` and below).  
All tables become card-list views on mobile.  
Forms stack vertically on `sm`, two-column grid on `md+`.

---

## 7. Lucide React Icon Map

| Feature | Icon |
|---|---|
| Dashboard home | `LayoutDashboard` |
| Loan application | `FileText` |
| KYC / Documents | `ShieldCheck` |
| Mobile Money | `Smartphone` |
| Notifications | `Bell` |
| Profile | `UserCircle` |
| Support | `LifeBuoy` |
| Approve | `CheckCircle2` |
| Reject / Decline | `XCircle` |
| Pending | `Clock` |
| Analytics | `BarChart3` |
| Settings | `Settings2` |
| Upload | `UploadCloud` |
| AI Assessment | `Sparkles` |
| Credit Score | `TrendingUp` |
| Risk High | `AlertTriangle` |
| Risk Low | `ShieldCheck` |
| Logout | `LogOut` |
| Search | `Search` |
| Filter | `SlidersHorizontal` |
| Bank / Finance | `Landmark` |
| Notifications badge | `BellDot` |

---

## 8. Third-Party Integrations

| Service | Purpose |
|---|---|
| **Supabase Auth** | Email/password + OAuth login, session management |
| **Supabase Storage** | KYC document file uploads (buckets per doc type) |
| **Supabase Realtime** | Live notification updates, application status changes |
| **Grok API** | AI credit scoring, risk level, recommendation |
| **Supabase Edge Functions** | Server-side Grok API calls, notification dispatch |

---

## 9. Environment Variables Required

```env
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
GROK_API_KEY=            # server-side only (Edge Function)
```
