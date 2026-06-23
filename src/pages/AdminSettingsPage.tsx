import { useEffect, useState, useCallback } from "react"
import { Settings2, Landmark, Bell, Users, ScrollText, Plus, Eye, Loader2, Check, Search, RefreshCw, ChevronLeft, ChevronRight } from "lucide-react"
import { useAuth } from "@/hooks/useAuth"
import { PageTransition } from "@/components/common/PageTransition"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { Switch } from "@/components/ui/switch"
import { Dialog } from "@/components/ui/dialog"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { DataTable } from "@/components/common/DataTable"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import {
  setPlatformSetting,
  getAllPlatformSettings,
  listStaffMembers,
  updateStaffRole,
  toggleStaffActive,
  inviteStaffMember,
  getAuditLogs,
  getAuditActorOptions,
} from "@/lib/api/admin"
import type { Profile, AuditLog } from "@/types/database.types"
import type { AuditLogFilters } from "@/lib/api/admin"

/* ─── Constants ─── */

const SECTIONS = [
  { id: "general", label: "General", icon: Settings2 },
  { id: "loan-rules", label: "Loan Rules", icon: Landmark },
  { id: "notifications", label: "Notification Templates", icon: Bell },
  { id: "users", label: "User Management", icon: Users },
  { id: "audit", label: "Audit Logs", icon: ScrollText },
] as const

type SectionId = (typeof SECTIONS)[number]["id"]

const CURRENCY_OPTIONS = [
  { value: "USD", label: "USD — US Dollar" },
  { value: "ZWL", label: "ZWL — Zimbabwe Dollar" },
]

const NOTIFICATION_TYPES = [
  { type: "application_submitted", label: "Application Submitted", icon: "📋" },
  { type: "application_approved", label: "Application Approved", icon: "✅" },
  { type: "application_rejected", label: "Application Rejected", icon: "❌" },
  { type: "kyc_approved", label: "KYC Approved", icon: "🪪" },
  { type: "kyc_rejected", label: "KYC Rejected", icon: "🪪" },
  { type: "payment_received", label: "Payment Received", icon: "💰" },
  { type: "payment_overdue", label: "Payment Overdue", icon: "⚠️" },
  { type: "account_created", label: "Account Created", icon: "👤" },
] as const

const FREQUENCY_OPTIONS = [
  { value: "weekly", label: "Weekly" },
  { value: "bi_weekly", label: "Bi-weekly" },
  { value: "monthly", label: "Monthly" },
  { value: "quarterly", label: "Quarterly" },
] as const

const ROLE_OPTIONS = [
  { value: "admin", label: "Admin" },
  { value: "loan_officer", label: "Loan Officer" },
]

/* ─── Helpers ─── */

function cn(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(" ")
}

type SaveState = "idle" | "saving" | "saved"

function SaveButton({ state, onClick }: { state: SaveState; onClick: () => void }) {
  return (
    <Button onClick={onClick} disabled={state === "saving"}>
      {state === "saving" ? (
        <><Loader2 className="mr-1 h-4 w-4 animate-spin" /> Saving...</>
      ) : state === "saved" ? (
        <><Check className="mr-1 h-4 w-4 text-green-400" /> Saved</>
      ) : (
        "Save"
      )}
    </Button>
  )
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", {
    year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit",
  })
}

/* ─── Page Component ─── */

export default function AdminSettingsPage() {
  const { user } = useAuth()
  const [activeSection, setActiveSection] = useState<SectionId>("general")

  return (
    <PageTransition>
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <Settings2 className="h-6 w-6 text-primary" />
          <div>
            <h1 className="text-2xl font-bold text-foreground">Settings</h1>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Configure platform settings and manage users.
            </p>
          </div>
        </div>

        {/* Mobile tabs */}
        <div className="lg:hidden">
          <Tabs value={activeSection} onValueChange={(v) => setActiveSection(v as SectionId)}>
            <TabsList className="w-full overflow-x-auto">
              {SECTIONS.map((s) => (
                <TabsTrigger key={s.id} value={s.id} className="gap-1.5 whitespace-nowrap">
                  <s.icon className="h-4 w-4" />
                  {s.label}
                </TabsTrigger>
              ))}
            </TabsList>
            {SECTIONS.map((s) => (
              <TabsContent key={s.id} value={s.id} className="mt-4">
                <SectionContent section={s.id} user={user} />
              </TabsContent>
            ))}
          </Tabs>
        </div>

        {/* Desktop sidebar + content */}
        <div className="hidden lg:flex gap-6">
          <nav className="w-48 shrink-0 space-y-1">
            {SECTIONS.map((s) => {
              const active = activeSection === s.id
              return (
                <button
                  key={s.id}
                  onClick={() => setActiveSection(s.id)}
                  className={cn(
                    "flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-all duration-200",
                    active
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "text-muted-foreground hover:bg-slate-100 hover:text-foreground",
                  )}
                >
                  <s.icon className="h-4 w-4 shrink-0" />
                  {s.label}
                </button>
              )
            })}
          </nav>
          <div className="min-w-0 flex-1">
            <div key={activeSection} className="animate-fade-in-up">
              <SectionContent section={activeSection} user={user} />
            </div>
          </div>
        </div>
      </div>
    </PageTransition>
  )
}

/* ─── Section Dispatcher ─── */

function SectionContent({ section, user }: { section: SectionId; user: ReturnType<typeof useAuth>["user"] }) {
  switch (section) {
    case "general": return <GeneralSection />
    case "loan-rules": return <LoanRulesSection />
    case "notifications": return <NotificationTemplatesSection />
    case "users": return <UserManagementSection currentUserId={user?.id} />
    case "audit": return <AuditLogsSection />
  }
}

/* ─── 1. General Section ─── */

interface GeneralForm {
  platform_name: string
  default_currency: string
  default_interest_rate: string
  max_loan_amount: string
  min_loan_amount: string
  default_repayment_months: string
}

const DEFAULT_GENERAL: GeneralForm = {
  platform_name: "AI Smart Banking",
  default_currency: "USD",
  default_interest_rate: "5",
  max_loan_amount: "50000",
  min_loan_amount: "100",
  default_repayment_months: "12",
}

function GeneralSection() {
  const [form, setForm] = useState<GeneralForm>(DEFAULT_GENERAL)
  const [loading, setLoading] = useState(true)
  const [saveState, setSaveState] = useState<SaveState>("idle")

  useEffect(() => {
    getAllPlatformSettings().then((settings) => {
      setForm({
        platform_name: (settings.platform_name as string) ?? DEFAULT_GENERAL.platform_name,
        default_currency: (settings.default_currency as string) ?? DEFAULT_GENERAL.default_currency,
        default_interest_rate: String((settings.default_interest_rate as number) ?? DEFAULT_GENERAL.default_interest_rate),
        max_loan_amount: String((settings.max_loan_amount as number) ?? DEFAULT_GENERAL.max_loan_amount),
        min_loan_amount: String((settings.min_loan_amount as number) ?? DEFAULT_GENERAL.min_loan_amount),
        default_repayment_months: String((settings.default_repayment_months as number) ?? DEFAULT_GENERAL.default_repayment_months),
      })
      setLoading(false)
    }).catch(() => setLoading(false))
  }, [])

  async function handleSave() {
    setSaveState("saving")
    try {
      const entries: [string, unknown][] = [
        ["platform_name", form.platform_name],
        ["default_currency", form.default_currency],
        ["default_interest_rate", parseFloat(form.default_interest_rate)],
        ["max_loan_amount", parseFloat(form.max_loan_amount)],
        ["min_loan_amount", parseFloat(form.min_loan_amount)],
        ["default_repayment_months", parseInt(form.default_repayment_months, 10)],
      ]
      await Promise.all(entries.map(([k, v]) => setPlatformSetting(k, v)))
      setSaveState("saved")
      setTimeout(() => setSaveState("idle"), 2000)
    } catch {
      setSaveState("idle")
    }
  }

  if (loading) {
    return <div className="h-64 animate-pulse rounded-lg bg-muted" />
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">General Settings</CardTitle>
        <CardDescription>Basic platform configuration.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="platform_name">Platform Name</Label>
          <Input id="platform_name" value={form.platform_name} onChange={(e) => setForm({ ...form, platform_name: e.target.value })} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="default_currency">Default Currency</Label>
          <Select id="default_currency" options={CURRENCY_OPTIONS} value={form.default_currency} onChange={(e) => setForm({ ...form, default_currency: e.target.value })} />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="default_interest_rate">Default Interest Rate (%)</Label>
            <Input id="default_interest_rate" type="number" min="0" step="0.1" value={form.default_interest_rate} onChange={(e) => setForm({ ...form, default_interest_rate: e.target.value })} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="default_repayment_months">Default Repayment Period (months)</Label>
            <Input id="default_repayment_months" type="number" min="1" value={form.default_repayment_months} onChange={(e) => setForm({ ...form, default_repayment_months: e.target.value })} />
          </div>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="max_loan_amount">Max Loan Amount</Label>
            <Input id="max_loan_amount" type="number" min="0" value={form.max_loan_amount} onChange={(e) => setForm({ ...form, max_loan_amount: e.target.value })} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="min_loan_amount">Min Loan Amount</Label>
            <Input id="min_loan_amount" type="number" min="0" value={form.min_loan_amount} onChange={(e) => setForm({ ...form, min_loan_amount: e.target.value })} />
          </div>
        </div>
        <div className="flex justify-end pt-2">
          <SaveButton state={saveState} onClick={handleSave} />
        </div>
      </CardContent>
    </Card>
  )
}

/* ─── 2. Loan Rules Section ─── */

interface LoanRulesForm {
  interest_method: "flat" | "reducing"
  frequencies: string[]
  auto_approve_enabled: boolean
  auto_approve_threshold: string
  dti_limit: string
}

const DEFAULT_LOAN_RULES: LoanRulesForm = {
  interest_method: "reducing",
  frequencies: ["monthly", "bi_weekly"],
  auto_approve_enabled: false,
  auto_approve_threshold: "750",
  dti_limit: "40",
}

function LoanRulesSection() {
  const [form, setForm] = useState<LoanRulesForm>(DEFAULT_LOAN_RULES)
  const [loading, setLoading] = useState(true)
  const [saveState, setSaveState] = useState<SaveState>("idle")

  useEffect(() => {
    getAllPlatformSettings().then((settings) => {
      const rules = settings.loan_rules as LoanRulesForm | undefined
      if (rules) {
        setForm(rules)
      }
      setLoading(false)
    }).catch(() => setLoading(false))
  }, [])

  function toggleFreq(value: string) {
    setForm((prev) => ({
      ...prev,
      frequencies: prev.frequencies.includes(value)
        ? prev.frequencies.filter((f) => f !== value)
        : [...prev.frequencies, value],
    }))
  }

  async function handleSave() {
    setSaveState("saving")
    try {
      await setPlatformSetting("loan_rules", {
        interest_method: form.interest_method,
        frequencies: form.frequencies,
        auto_approve_enabled: form.auto_approve_enabled,
        auto_approve_threshold: parseInt(form.auto_approve_threshold, 10),
        dti_limit: parseFloat(form.dti_limit),
      })
      setSaveState("saved")
      setTimeout(() => setSaveState("idle"), 2000)
    } catch {
      setSaveState("idle")
    }
  }

  if (loading) {
    return <div className="h-64 animate-pulse rounded-lg bg-muted" />
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Loan Rules</CardTitle>
        <CardDescription>Configure loan product rules and risk thresholds.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Interest Calculation Method */}
        <fieldset>
          <legend className="mb-2 text-sm font-medium">Interest Calculation Method</legend>
          <div className="flex gap-6">
            <label className="flex items-center gap-2 text-sm">
              <input type="radio" name="interestMethod" checked={form.interest_method === "flat"} onChange={() => setForm({ ...form, interest_method: "flat" })} className="accent-primary" />
              Flat Rate
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="radio" name="interestMethod" checked={form.interest_method === "reducing"} onChange={() => setForm({ ...form, interest_method: "reducing" })} className="accent-primary" />
              Reducing Balance
            </label>
          </div>
        </fieldset>

        {/* Repayment Frequencies */}
        <fieldset>
          <legend className="mb-2 text-sm font-medium">Allowed Repayment Frequencies</legend>
          <div className="flex flex-wrap gap-4">
            {FREQUENCY_OPTIONS.map((opt) => (
              <label key={opt.value} className="flex items-center gap-2 text-sm">
                <Checkbox checked={form.frequencies.includes(opt.value)} onChange={() => toggleFreq(opt.value)} />
                {opt.label}
              </label>
            ))}
          </div>
        </fieldset>

        {/* Auto-approve */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <Label>Auto-approve Threshold</Label>
              <p className="text-xs text-muted-foreground">Applications with credit score above this threshold auto-approve.</p>
            </div>
            <Switch checked={form.auto_approve_enabled} onCheckedChange={(v) => setForm({ ...form, auto_approve_enabled: v })} />
          </div>
          {form.auto_approve_enabled && (
            <Input
              type="number"
              min="0"
              max="1000"
              value={form.auto_approve_threshold}
              onChange={(e) => setForm({ ...form, auto_approve_threshold: e.target.value })}
              className="w-32"
            />
          )}
        </div>

        {/* DTI Limit */}
        <div className="space-y-2">
          <Label htmlFor="dti_limit">Debt-to-Income Limit (%)</Label>
          <p className="text-xs text-muted-foreground">Applications exceeding this ratio are automatically rejected.</p>
          <Input id="dti_limit" type="number" min="0" max="100" value={form.dti_limit} onChange={(e) => setForm({ ...form, dti_limit: e.target.value })} className="w-32" />
        </div>

        <div className="flex justify-end pt-2">
          <SaveButton state={saveState} onClick={handleSave} />
        </div>
      </CardContent>
    </Card>
  )
}

/* ─── 3. Notification Templates Section ─── */

interface TemplateEntry {
  title: string
  body: string
}

function NotificationTemplatesSection() {
  const [templates, setTemplates] = useState<Record<string, TemplateEntry>>({})
  const [loading, setLoading] = useState(true)
  const [savingKey, setSavingKey] = useState<string | null>(null)

  useEffect(() => {
    getAllPlatformSettings().then((settings) => {
      const stored = settings.notification_templates as Record<string, TemplateEntry> | undefined
      if (stored) {
        setTemplates(stored)
      } else {
        const defaults: Record<string, TemplateEntry> = {}
        for (const nt of NOTIFICATION_TYPES) {
          defaults[nt.type] = {
            title: nt.label,
            body: `Your {type} has been processed. Reference: {application_number}.`,
          }
        }
        setTemplates(defaults)
      }
      setLoading(false)
    }).catch(() => setLoading(false))
  }, [])

  function updateTemplate(type: string, field: keyof TemplateEntry, value: string) {
    setTemplates((prev) => ({
      ...prev,
      [type]: { ...prev[type], [field]: value },
    }))
  }

  async function saveRow(type: string) {
    setSavingKey(type)
    try {
      await setPlatformSetting("notification_templates", templates)
      await new Promise((r) => setTimeout(r, 600))
      setSavingKey(null)
    } catch {
      setSavingKey(null)
    }
  }

  if (loading) {
    return <div className="h-64 animate-pulse rounded-lg bg-muted" />
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Notification Templates</CardTitle>
        <CardDescription>Edit email/push notification titles and body text. Use variables: &#123;applicant_name&#125;, &#123;loan_amount&#125;, &#123;application_number&#125;</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {NOTIFICATION_TYPES.map((nt) => {
          const tpl = templates[nt.type] ?? { title: "", body: "" }
          const isSaving = savingKey === nt.type
          return (
            <div key={nt.type} className="rounded-lg border border-border p-4">
              <div className="mb-3 flex items-center gap-2">
                <span className="text-lg">{nt.icon}</span>
                <span className="text-sm font-medium">{nt.label}</span>
              </div>
              <div className="space-y-3">
                <div>
                  <Label className="text-xs">Title</Label>
                  <Input value={tpl.title} onChange={(e) => updateTemplate(nt.type, "title", e.target.value)} />
                </div>
                <div>
                  <Label className="text-xs">Body</Label>
                  <textarea
                    value={tpl.body}
                    onChange={(e) => updateTemplate(nt.type, "body", e.target.value)}
                    rows={2}
                    className="mt-1 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  />
                </div>
                <div className="flex justify-end">
                  <Button size="sm" variant="outline" onClick={() => saveRow(nt.type)} disabled={isSaving}>
                    {isSaving ? <><Loader2 className="mr-1 h-3 w-3 animate-spin" /> Saving...</> : "Save Row"}
                  </Button>
                </div>
              </div>
            </div>
          )
        })}
      </CardContent>
    </Card>
  )
}

/* ─── 4. User Management Section ─── */

function UserManagementSection({ currentUserId }: { currentUserId?: string }) {
  const [staff, setStaff] = useState<Profile[]>([])
  const [loading, setLoading] = useState(true)
  const [inviteOpen, setInviteOpen] = useState(false)
  const [inviteEmail, setInviteEmail] = useState("")
  const [inviteRole, setInviteRole] = useState("loan_officer")
  const [inviting, setInviting] = useState(false)
  const [roleUpdating, setRoleUpdating] = useState<string | null>(null)
  const [toggling, setToggling] = useState<string | null>(null)

  const fetchStaff = useCallback(async () => {
    setLoading(true)
    try {
      const data = await listStaffMembers()
      setStaff(data)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchStaff() }, [fetchStaff])

  async function handleRoleChange(userId: string, newRole: "admin" | "loan_officer") {
    setRoleUpdating(userId)
    try {
      await updateStaffRole(userId, newRole)
      setStaff((prev) => prev.map((p) => (p.id === userId ? { ...p, role: newRole } : p)))
    } finally {
      setRoleUpdating(null)
    }
  }

  async function handleToggleActive(userId: string, active: boolean) {
    setToggling(userId)
    try {
      await toggleStaffActive(userId, active)
      setStaff((prev) => prev.map((p) => (p.id === userId ? { ...p, is_active: active } : p)))
    } finally {
      setToggling(null)
    }
  }

  async function handleInvite() {
    if (!inviteEmail) return
    setInviting(true)
    try {
      await inviteStaffMember(inviteEmail, inviteRole)
      setInviteOpen(false)
      setInviteEmail("")
      fetchStaff()
    } finally {
      setInviting(false)
    }
  }

  const columns = [
    {
      key: "first_name" as keyof Profile,
      label: "Name",
      render: (_val: Profile[keyof Profile], row: Profile) => (
        <span className="font-medium text-foreground">{row.first_name ?? ""} {row.last_name ?? ""}</span>
      ),
    },
    {
      key: "email" as keyof Profile,
      label: "Email",
    },
    {
      key: "role" as keyof Profile,
      label: "Role",
      render: (_val: Profile[keyof Profile], row: Profile) => (
        <span className="capitalize">{row.role.replace("_", " ")}</span>
      ),
    },
    {
      key: "is_active" as keyof Profile,
      label: "Status",
      render: (_val: Profile[keyof Profile], row: Profile) => (
        <span className={row.is_active !== false ? "text-green-600" : "text-destructive"}>
          {row.is_active !== false ? "Active" : "Inactive"}
        </span>
      ),
    },
    {
      key: "updated_at" as keyof Profile,
      label: "Last Login",
      hideOnMobile: true,
      render: (_val: Profile[keyof Profile], row: Profile) => (
        <span className="text-muted-foreground">{row.updated_at ? formatDate(row.updated_at) : "—"}</span>
      ),
    },
    {
      key: "id" as keyof Profile,
      label: "Actions",
      render: (_val: Profile[keyof Profile], row: Profile) => {
        const isSelf = row.id === currentUserId
        return (
          <div className="flex items-center gap-2">
            <select
              value={row.role}
              onChange={(e) => handleRoleChange(row.id, e.target.value as "admin" | "loan_officer")}
              disabled={roleUpdating === row.id}
              className="h-7 rounded border border-input bg-background px-2 text-xs"
            >
              {ROLE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
            <Switch
              checked={row.is_active !== false}
              onCheckedChange={(v) => handleToggleActive(row.id, v)}
              disabled={toggling === row.id || isSelf}
              title={isSelf ? "Cannot deactivate your own account" : undefined}
            />
          </div>
        )
      },
    },
  ]

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-base font-semibold text-foreground">Staff Members</h3>
          <p className="text-sm text-muted-foreground">Manage admin and loan officer accounts.</p>
        </div>
        <Button size="sm" onClick={() => setInviteOpen(true)}>
          <Plus className="mr-1 h-4 w-4" /> Invite Staff
        </Button>
      </div>

      <DataTable
        columns={columns}
        data={staff}
        loading={loading}
        emptyMessage="No staff members found."
        keyExtractor={(row) => row.id}
      />

      {/* Invite Modal */}
      <Dialog open={inviteOpen} onClose={() => setInviteOpen(false)} title="Invite Staff Member">
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Email Address</Label>
            <Input type="email" value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} placeholder="colleague@example.com" />
          </div>
          <div className="space-y-2">
            <Label>Role</Label>
            <Select
              options={ROLE_OPTIONS}
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" onClick={() => setInviteOpen(false)} disabled={inviting}>Cancel</Button>
            <Button onClick={handleInvite} disabled={inviting || !inviteEmail}>
              {inviting ? <><Loader2 className="mr-1 h-4 w-4 animate-spin" /> Sending...</> : "Send Invite"}
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  )
}

/* ─── 5. Audit Logs Section ─── */

function AuditLogsSection() {
  const [logs, setLogs] = useState<AuditLog[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [actorOptions, setActorOptions] = useState<{ id: string; name: string }[]>([])
  const [filters, setFilters] = useState<AuditLogFilters>({ dateFrom: null, dateTo: null, actor: null, action: null })
  const [filterCopy, setFilterCopy] = useState<AuditLogFilters>({ dateFrom: null, dateTo: null, actor: null, action: null })
  const [viewChanges, setViewChanges] = useState<AuditLog | null>(null)
  const pageSize = 20
  const totalPages = Math.ceil(total / pageSize)

  useEffect(() => {
    getAuditActorOptions().then(setActorOptions).catch(() => {})
  }, [])

  useEffect(() => {
    setLoading(true)
    getAuditLogs(filterCopy, page, pageSize).then((result) => {
      setLogs(result.data)
      setTotal(result.total)
      setLoading(false)
    }).catch(() => setLoading(false))
  }, [filterCopy, page])

  function applyFilters() {
    setPage(1)
    setFilterCopy({ ...filters })
  }

  const logColumns = [
    {
      key: "created_at" as keyof AuditLog,
      label: "Timestamp",
      render: (_val: AuditLog[keyof AuditLog], row: AuditLog) => (
        <span className="whitespace-nowrap text-xs">{formatDate(row.created_at)}</span>
      ),
    },
    {
      key: "actor_id" as keyof AuditLog,
      label: "Actor",
      render: (_val: AuditLog[keyof AuditLog], row: AuditLog) => {
        const actor = actorOptions.find((a) => a.id === row.actor_id)
        return <span className="text-sm">{actor?.name ?? row.actor_id.slice(0, 8)}</span>
      },
    },
    {
      key: "action" as keyof AuditLog,
      label: "Action",
      render: (_val: AuditLog[keyof AuditLog], row: AuditLog) => (
        <span className="capitalize">{row.action.replace(/_/g, " ")}</span>
      ),
    },
    {
      key: "entity_type" as keyof AuditLog,
      label: "Entity",
      render: (_val: AuditLog[keyof AuditLog], row: AuditLog) => (
        <span className="text-sm">{row.entity_type}/{row.entity_id.slice(0, 8)}</span>
      ),
    },
    {
      key: "id" as keyof AuditLog,
      label: "Changes",
      render: (_val: AuditLog[keyof AuditLog], row: AuditLog) => (
        row.old_values || row.new_values ? (
          <Button variant="ghost" size="sm" onClick={() => setViewChanges(row)}>
            <Eye className="h-3 w-3" /> View
          </Button>
        ) : (
          <span className="text-xs text-muted-foreground">—</span>
        )
      ),
    },
    {
      key: "ip_address" as keyof AuditLog,
      label: "IP",
      hideOnMobile: true,
      render: (_val: AuditLog[keyof AuditLog], row: AuditLog) => (
        <span className="text-xs text-muted-foreground">{row.ip_address ?? "—"}</span>
      ),
    },
  ]

  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-base font-semibold text-foreground">Audit Logs</h3>
        <p className="text-sm text-muted-foreground">Track all administrative actions.</p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-end gap-3 rounded-lg border border-border bg-card p-4">
        <div className="space-y-1">
          <Label className="text-xs">From</Label>
          <input type="date" value={filters.dateFrom ?? ""} onChange={(e) => setFilters({ ...filters, dateFrom: e.target.value || null })} className="h-8 rounded border border-input bg-background px-2 text-xs" />
        </div>
        <div className="space-y-1">
          <Label className="text-xs">To</Label>
          <input type="date" value={filters.dateTo ?? ""} onChange={(e) => setFilters({ ...filters, dateTo: e.target.value || null })} className="h-8 rounded border border-input bg-background px-2 text-xs" />
        </div>
        <div className="space-y-1">
          <Label className="text-xs">Actor</Label>
          <select value={filters.actor ?? ""} onChange={(e) => setFilters({ ...filters, actor: e.target.value || null })} className="h-8 rounded border border-input bg-background px-2 text-xs">
            <option value="">All</option>
            {actorOptions.map((a) => (
              <option key={a.id} value={a.id}>{a.name}</option>
            ))}
          </select>
        </div>
        <div className="space-y-1">
          <Label className="text-xs">Action</Label>
          <Input value={filters.action ?? ""} onChange={(e) => setFilters({ ...filters, action: e.target.value || null })} placeholder="Search action..." className="h-8 w-36 text-xs" />
        </div>
        <Button size="sm" variant="outline" onClick={applyFilters}><Search className="h-3 w-3" /> Filter</Button>
        <Button size="sm" variant="ghost" onClick={() => { setFilters({ dateFrom: null, dateTo: null, actor: null, action: null }); setFilterCopy({ dateFrom: null, dateTo: null, actor: null, action: null }); setPage(1) }}><RefreshCw className="h-3 w-3" /> Reset</Button>
      </div>

      <DataTable
        columns={logColumns}
        data={logs}
        loading={loading}
        emptyMessage="No audit log entries found."
        keyExtractor={(row) => row.id}
      />

      {/* Pagination */}
      {total > pageSize && (
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>{total} entries — Page {page} of {totalPages}</span>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>
              <ChevronLeft className="h-3 w-3" /> Previous
            </Button>
            <Button size="sm" variant="outline" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>
              Next <ChevronRight className="h-3 w-3" />
            </Button>
          </div>
        </div>
      )}

      {/* Changes Dialog */}
      <Dialog open={!!viewChanges} onClose={() => setViewChanges(null)} title="Changes" className="max-w-2xl">
        {viewChanges && (
          <div className="space-y-4">
            <div>
              <Label className="text-xs text-muted-foreground">Action</Label>
              <p className="text-sm font-medium capitalize">{viewChanges.action.replace(/_/g, " ")} on {viewChanges.entity_type}/{viewChanges.entity_id}</p>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <Label className="text-xs text-red-500">Old Values</Label>
                <pre className="mt-1 max-h-48 overflow-auto rounded border border-red-200 bg-red-50 p-2 text-xs text-red-800">
                  {JSON.stringify(viewChanges.old_values ?? {}, null, 2)}
                </pre>
              </div>
              <div>
                <Label className="text-xs text-green-600">New Values</Label>
                <pre className="mt-1 max-h-48 overflow-auto rounded border border-green-200 bg-green-50 p-2 text-xs text-green-800">
                  {JSON.stringify(viewChanges.new_values ?? {}, null, 2)}
                </pre>
              </div>
            </div>
            <p className="text-xs text-muted-foreground">IP: {viewChanges.ip_address ?? "—"} · {formatDate(viewChanges.created_at)}</p>
          </div>
        )}
      </Dialog>
    </div>
  )
}
