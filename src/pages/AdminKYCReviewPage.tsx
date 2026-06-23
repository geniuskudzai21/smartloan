import { useEffect, useState, useCallback } from "react"
import { ShieldCheck, Clock, CreditCard, Receipt, Zap, Landmark, FileText, CheckCircle2, XCircle, Eye } from "lucide-react"
import { supabase } from "@/lib/supabase"
import { useAuthStore } from "@/store/authStore"
import { PageTransition } from "@/components/common/PageTransition"
import { StatusBadge } from "@/components/common/StatusBadge"
import { Button } from "@/components/ui/button"
import { Avatar } from "@/components/ui/avatar"
import { toast } from "@/components/ui/use-toast"
import { cn } from "@/lib/utils"
import { AdminDocumentReviewModal } from "@/components/kyc/AdminDocumentReviewModal"
import type { KYCDocument, Profile } from "@/types/database.types"

const REQUIRED_DOC_TYPES = [
  "national_id",
  "pay_slip",
  "utility_bill",
  "bank_statement",
  "proof_of_residence",
] as const

const DOCUMENT_TYPE_CONFIG: Record<string, { icon: typeof CreditCard; label: string }> = {
  national_id: { icon: CreditCard, label: "National ID" },
  passport: { icon: CreditCard, label: "Passport" },
  proof_of_residence: { icon: FileText, label: "Proof of Residence" },
  pay_slip: { icon: Receipt, label: "Payslip" },
  bank_statement: { icon: Landmark, label: "Bank Statement" },
  utility_bill: { icon: Zap, label: "Utility Bill" },
  business_license: { icon: FileText, label: "Business License" },
  other: { icon: FileText, label: "Other" },
}

interface SummaryCounts {
  pending: number
  approved: number
  rejected: number
  under_review: number
}

interface PendingDocument extends KYCDocument {
  profiles: Pick<Profile, "id" | "first_name" | "last_name" | "email" | "avatar_url"> | null
}

interface CustomerKYC {
  user_id: string
  first_name: string | null
  last_name: string | null
  email: string | null
  avatar_url: string | null
  documents: KYCDocument[]
  approved_count: number
  total_required: number
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  })
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function getDocStatusDot(doc: KYCDocument | undefined): { color: string; label: string } {
  if (!doc) return { color: "bg-gray-300", label: "Not uploaded" }
  switch (doc.status) {
    case "approved":
      return { color: "bg-green-500", label: "Approved" }
    case "rejected":
      return { color: "bg-red-500", label: "Rejected" }
    default:
      return { color: "bg-amber-400", label: "Pending" }
  }
}

async function fetchSummaryCounts(): Promise<SummaryCounts> {
  const { data, error } = await supabase
    .from("kyc_documents")
    .select("status")

  if (error) throw error

  const counts: SummaryCounts = { pending: 0, approved: 0, rejected: 0, under_review: 0 }
  for (const row of data ?? []) {
    if (row.status in counts) {
      counts[row.status as keyof SummaryCounts]++
    }
  }
  return counts
}

async function fetchPendingDocuments(): Promise<PendingDocument[]> {
  const { data, error } = await supabase
    .from("kyc_documents")
    .select("*, profiles!kyc_documents_user_id_fkey(id, first_name, last_name, email, avatar_url)")
    .eq("status", "under_review")
    .order("created_at", { ascending: true })

  if (error) throw error
  return (data ?? []) as unknown as PendingDocument[]
}

async function fetchAllDocumentsForProgress(): Promise<KYCDocument[]> {
  const { data, error } = await supabase
    .from("kyc_documents")
    .select("*")
    .order("created_at", { ascending: false })

  if (error) throw error
  return data ?? []
}

function buildCustomerKYCList(docs: KYCDocument[]): CustomerKYC[] {
  const grouped = new Map<string, KYCDocument[]>()

  for (const doc of docs) {
    const existing = grouped.get(doc.user_id) ?? []
    existing.push(doc)
    grouped.set(doc.user_id, existing)
  }

  const list: CustomerKYC[] = []
  for (const [userId, userDocs] of grouped) {
      const approvedCount = userDocs.filter((d) => d.status === "approved").length

      list.push({
        user_id: userId,
        first_name: null,
      last_name: null,
      email: null,
      avatar_url: null,
      documents: userDocs,
      approved_count: approvedCount,
      total_required: REQUIRED_DOC_TYPES.length,
    })
  }

  return list
}

export default function AdminKYCReviewPage() {
  const { profile: currentProfile } = useAuthStore()

  const [summary, setSummary] = useState<SummaryCounts | null>(null)
  const [pendingDocs, setPendingDocs] = useState<PendingDocument[]>([])
  const [customerKYCList, setCustomerKYCList] = useState<CustomerKYC[]>([])
  const [loading, setLoading] = useState(true)
  const [reviewModalOpen, setReviewModalOpen] = useState(false)
  const [reviewDocs, setReviewDocs] = useState<PendingDocument[]>([])
  const [reviewActiveDocId, setReviewActiveDocId] = useState<string | undefined>()

  const [removingId, setRemovingId] = useState<string | null>(null)

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const [summaryData, pendingData, allDocs] = await Promise.all([
        fetchSummaryCounts(),
        fetchPendingDocuments(),
        fetchAllDocumentsForProgress(),
      ])

      setSummary(summaryData)
      setPendingDocs(pendingData)
      setCustomerKYCList(buildCustomerKYCList(allDocs))

      const userIds = new Set(pendingData.map((d) => d.user_id))
      const profileIds = [...userIds, ...new Set(allDocs.map((d) => d.user_id))]

      const { data: profiles } = await supabase
        .from("profiles")
        .select("id, first_name, last_name, email, avatar_url")
        .in("id", profileIds)

      const profileMap = new Map((profiles ?? []).map((p) => [p.id, p]))

      setPendingDocs((prev) =>
        prev.map((d) => ({ ...d, profiles: profileMap.get(d.user_id) ?? null })),
      )

      setCustomerKYCList((prev) =>
        prev.map((c) => {
          const p = profileMap.get(c.user_id)
          return {
            ...c,
            first_name: p?.first_name ?? null,
            last_name: p?.last_name ?? null,
            email: p?.email ?? null,
            avatar_url: p?.avatar_url ?? null,
          }
        }),
      )
    } catch (err) {
      toast({
        title: "Error loading KYC data",
        description: err instanceof Error ? err.message : "Something went wrong",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadData()
  }, [loadData])

  const openReviewModal = useCallback((doc: PendingDocument, allCustomerDocs: PendingDocument[]) => {
    const customerDocs = allCustomerDocs.filter((d) => d.user_id === doc.user_id)
    setReviewDocs(customerDocs)
    setReviewActiveDocId(doc.id)
    setReviewModalOpen(true)
  }, [])

  const handleApprove = useCallback(
    async (docId: string) => {
      if (!currentProfile?.id) return

      setRemovingId(docId)

      try {
        const doc = pendingDocs.find((d) => d.id === docId)
        if (!doc) return

        await new Promise((resolve) => setTimeout(resolve, 300))

        const { error } = await supabase
          .from("kyc_documents")
          .update({
            status: "approved",
            reviewed_by: currentProfile.id,
            reviewed_at: new Date().toISOString(),
          })
          .eq("id", docId)

        if (error) throw error

        supabase.functions.invoke("send-notification", {
          body: {
            user_id: doc.user_id,
            type: "kyc_approved",
            title: "Document Approved",
            body: `Your ${doc.document_type.replace(/_/g, " ")} has been approved.`,
            related_entity_type: "kyc_document",
            related_entity_id: docId,
          },
        }).catch(() => {})

        setPendingDocs((prev) => prev.filter((d) => d.id !== docId))
        setSummary((prev) =>
          prev
            ? { ...prev, under_review: Math.max(0, prev.under_review - 1), approved: prev.approved + 1 }
            : prev,
        )
      } catch (err) {
        toast({
          title: "Error",
          description: "Failed to approve document.",
          variant: "destructive",
        })
        setRemovingId(null)
      }
    },
    [currentProfile?.id, pendingDocs],
  )

  const handleReject = useCallback(
    async (docId: string, reason: string) => {
      if (!currentProfile?.id) return

      setRemovingId(docId)

      try {
        const doc = pendingDocs.find((d) => d.id === docId)
        if (!doc) return

        await new Promise((resolve) => setTimeout(resolve, 300))

        const { error } = await supabase
          .from("kyc_documents")
          .update({
            status: "rejected",
            rejection_reason: reason,
            reviewed_by: currentProfile.id,
            reviewed_at: new Date().toISOString(),
          })
          .eq("id", docId)

        if (error) throw error

        supabase.functions.invoke("send-notification", {
          body: {
            user_id: doc.user_id,
            type: "kyc_rejected",
            title: "Document Rejected",
            body: `Your ${doc.document_type.replace(/_/g, " ")} has been rejected. Reason: ${reason}`,
            related_entity_type: "kyc_document",
            related_entity_id: docId,
          },
        }).catch(() => {})

        setPendingDocs((prev) => prev.filter((d) => d.id !== docId))
        setSummary((prev) =>
          prev
            ? { ...prev, under_review: Math.max(0, prev.under_review - 1), rejected: prev.rejected + 1 }
            : prev,
        )
      } catch (err) {
        toast({
          title: "Error",
          description: "Failed to reject document.",
          variant: "destructive",
        })
        setRemovingId(null)
      }
    },
    [currentProfile?.id, pendingDocs],
  )

  const totalPending = (summary?.pending ?? 0) + (summary?.under_review ?? 0)

  return (
    <PageTransition>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <ShieldCheck className="h-7 w-7 text-accent" />
            <div>
              <h1 className="text-2xl font-bold text-foreground">KYC Review</h1>
              <p className="mt-0.5 text-sm text-muted-foreground">
                Review and verify customer identification documents.
              </p>
            </div>
          </div>
        </div>

        {/* Summary pills */}
        <div className="flex flex-wrap gap-3">
          <div className="inline-flex items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-4 py-1.5 text-sm font-medium text-amber-700">
            <Clock className="h-4 w-4" />
            Pending: {loading ? "..." : totalPending}
          </div>
          <div className="inline-flex items-center gap-2 rounded-full border border-green-200 bg-green-50 px-4 py-1.5 text-sm font-medium text-green-700">
            <CheckCircle2 className="h-4 w-4" />
            Approved: {loading ? "..." : summary?.approved ?? 0}
          </div>
          <div className="inline-flex items-center gap-2 rounded-full border border-red-200 bg-red-50 px-4 py-1.5 text-sm font-medium text-red-700">
            <XCircle className="h-4 w-4" />
            Rejected: {loading ? "..." : summary?.rejected ?? 0}
          </div>
        </div>

        {/* Queue Table */}
        <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
          {loading ? (
            <div className="space-y-0">
              <div className="flex items-center gap-4 border-b border-border px-4 py-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="h-3 flex-1 animate-pulse rounded bg-muted" />
                ))}
                <div className="h-3 w-24 animate-pulse rounded bg-muted" />
              </div>
              {Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  className="flex items-center gap-4 border-b border-border px-4 py-4 last:border-0"
                >
                  {Array.from({ length: 6 }).map((_, j) => (
                    <div key={j} className="h-4 flex-1 animate-pulse rounded bg-muted" />
                  ))}
                  <div className="flex gap-2">
                    <div className="h-8 w-16 animate-pulse rounded bg-muted" />
                    <div className="h-8 w-20 animate-pulse rounded bg-muted" />
                    <div className="h-8 w-16 animate-pulse rounded bg-muted" />
                  </div>
                </div>
              ))}
            </div>
          ) : pendingDocs.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16">
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-green-50">
                <ShieldCheck className="h-8 w-8 text-green-500" />
              </div>
              <h3 className="mb-1 text-lg font-semibold text-foreground">
                KYC Queue Clear
              </h3>
              <p className="text-sm text-muted-foreground">
                All submitted documents have been reviewed.
              </p>
            </div>
          ) : (
            <>
              {/* Desktop table */}
              <div className="hidden md:block">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-border bg-muted/50">
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground">
                        Customer
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground">
                        Document Type
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground">
                        Uploaded
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground">
                        File Size
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground">
                        Status
                      </th>
                      <th className="px-4 py-3 text-right text-xs font-medium uppercase tracking-wider text-muted-foreground">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {pendingDocs.map((doc) => {
                      const config = DOCUMENT_TYPE_CONFIG[doc.document_type]
                      const DocIcon = config?.icon ?? FileText
                      const profile = doc.profiles

                      return (
                        <tr
                          key={doc.id}
                          className={cn(
                            "border-b border-border transition-all duration-300 last:border-0",
                            removingId === doc.id
                              ? "translate-y-[-8px] opacity-0"
                              : "opacity-100",
                          )}
                        >
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-3">
                              <Avatar
                                src={profile?.avatar_url}
                                alt={`${profile?.first_name ?? ""} ${profile?.last_name ?? ""}`}
                                fallback={`${profile?.first_name?.[0] ?? "?"}${profile?.last_name?.[0] ?? ""}`}
                                size={36}
                              />
                              <div>
                                <p className="text-sm font-medium text-foreground">
                                  {profile?.first_name ?? "Unknown"} {profile?.last_name ?? ""}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                  {profile?.email ?? "—"}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <DocIcon className="h-4 w-4 text-muted-foreground" />
                              <span className="text-sm text-foreground">
                                {config?.label ?? doc.document_type.replace(/_/g, " ")}
                              </span>
                            </div>
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-sm text-muted-foreground">
                            {formatDate(doc.created_at)}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-sm text-muted-foreground">
                            {formatFileSize(doc.file_size_bytes)}
                          </td>
                          <td className="px-4 py-3">
                            <StatusBadge status={doc.status === "approved" ? "kyc_successful" : doc.status as "pending" | "under_review" | "rejected"} size="sm" />
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="flex items-center justify-end gap-1">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => openReviewModal(doc, pendingDocs)}
                              >
                                <Eye className="h-3.5 w-3.5" />
                                View Doc
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="text-green-600 hover:text-green-700 hover:bg-green-50"
                                onClick={() => handleApprove(doc.id)}
                                disabled={!!removingId}
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Approve
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="text-red-600 hover:text-red-700 hover:bg-red-50"
                                onClick={() => {
                                  setReviewDocs(pendingDocs.filter((d) => d.user_id === doc.user_id))
                                  setReviewActiveDocId(doc.id)
                                  setReviewModalOpen(true)
                                }}
                                disabled={!!removingId}
                              >
                                <XCircle className="h-3.5 w-3.5" />
                                Reject
                              </Button>
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile cards */}
              <div className="space-y-3 p-4 md:hidden">
                {pendingDocs.map((doc) => {
                  const config = DOCUMENT_TYPE_CONFIG[doc.document_type]
                  const DocIcon = config?.icon ?? FileText
                  const profile = doc.profiles

                  return (
                    <div
                      key={doc.id}
                      className={cn(
                        "rounded-xl border border-border bg-card p-4 shadow-sm transition-all duration-300",
                        removingId === doc.id && "translate-y-[-8px] opacity-0",
                      )}
                    >
                      <div className="mb-3 flex items-start justify-between">
                        <div className="flex items-center gap-3">
                          <Avatar
                            src={profile?.avatar_url}
                            alt={`${profile?.first_name ?? ""} ${profile?.last_name ?? ""}`}
                            fallback={`${profile?.first_name?.[0] ?? "?"}${profile?.last_name?.[0] ?? ""}`}
                            size={36}
                          />
                          <div>
                            <p className="text-sm font-medium text-foreground">
                              {profile?.first_name ?? "Unknown"} {profile?.last_name ?? ""}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {profile?.email ?? "—"}
                            </p>
                          </div>
                        </div>
                        <StatusBadge status={doc.status === "approved" ? "kyc_successful" : doc.status as "pending" | "under_review" | "rejected"} size="sm" />
                      </div>
                      <div className="mb-3 flex items-center gap-2 text-sm">
                        <DocIcon className="h-4 w-4 text-muted-foreground" />
                        <span className="font-medium text-foreground">
                          {config?.label ?? doc.document_type.replace(/_/g, " ")}
                        </span>
                        <span className="text-muted-foreground">·</span>
                        <span className="text-muted-foreground">{formatDate(doc.created_at)}</span>
                        <span className="text-muted-foreground">·</span>
                        <span className="text-muted-foreground">{formatFileSize(doc.file_size_bytes)}</span>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          className="flex-1"
                          onClick={() => openReviewModal(doc, pendingDocs)}
                        >
                          <Eye className="h-3.5 w-3.5" />
                          View
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="flex-1 border-green-200 text-green-700 hover:bg-green-50"
                          onClick={() => handleApprove(doc.id)}
                          disabled={!!removingId}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Approve
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="flex-1 border-red-200 text-red-700 hover:bg-red-50"
                          onClick={() => {
                            setReviewDocs(pendingDocs.filter((d) => d.user_id === doc.user_id))
                            setReviewActiveDocId(doc.id)
                            setReviewModalOpen(true)
                          }}
                          disabled={!!removingId}
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          Reject
                        </Button>
                      </div>
                    </div>
                  )
                })}
              </div>
            </>
          )}
        </div>

        {/* Customer KYC Progress */}
        {customerKYCList.length > 0 && (
          <div>
            <h2 className="mb-4 text-lg font-semibold text-foreground">
              Customer KYC Overview
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {customerKYCList.map((customer) => {
                const progressPct = Math.min(
                  100,
                  Math.round((customer.approved_count / customer.total_required) * 100),
                )

                const overallStatus: "kyc_successful" | "under_review" | "rejected" | "pending" =
                  customer.approved_count >= customer.total_required
                    ? "kyc_successful"
                    : customer.documents.some((d) => d.status === "rejected")
                      ? "rejected"
                      : customer.documents.length > 0
                        ? "under_review"
                        : "pending"

                return (
                  <div
                    key={customer.user_id}
                    className="rounded-xl border border-border bg-card p-4 shadow-sm"
                  >
                    <div className="mb-3 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <Avatar
                          src={customer.avatar_url}
                          alt={`${customer.first_name ?? ""} ${customer.last_name ?? ""}`}
                          fallback={`${customer.first_name?.[0] ?? "?"}${customer.last_name?.[0] ?? ""}`}
                          size={40}
                        />
                        <div>
                          <p className="text-sm font-medium text-foreground">
                            {customer.first_name ?? "Unknown"} {customer.last_name ?? ""}
                          </p>
                          <p className="text-xs text-muted-foreground">{customer.email ?? "—"}</p>
                        </div>
                      </div>
                      <StatusBadge status={overallStatus} size="sm" />
                    </div>

                    {/* Progress bar */}
                    <div className="mb-3">
                      <div className="mb-1 flex items-center justify-between text-xs">
                        <span className="text-muted-foreground">KYC Progress</span>
                        <span className="font-medium text-foreground">
                          {customer.approved_count}/{customer.total_required}
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full bg-accent transition-all duration-700 ease-out"
                          style={{ width: `${progressPct}%` }}
                        />
                      </div>
                    </div>

                    {/* Document status dots */}
                    <div className="flex flex-wrap gap-2">
                      {REQUIRED_DOC_TYPES.map((docType) => {
                        const doc = customer.documents.find((d) => d.document_type === docType)
                        const { color, label } = getDocStatusDot(doc)
                        const config = DOCUMENT_TYPE_CONFIG[docType]

                        return (
                          <div
                            key={docType}
                            className="flex items-center gap-1.5 rounded-md bg-muted/50 px-2 py-1"
                            title={label}
                          >
                            <span className={cn("h-2 w-2 rounded-full", color)} />
                            <span className="text-xs text-muted-foreground">
                              {config?.label ?? docType.replace(/_/g, " ")}
                            </span>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </div>

      {/* Document Review Modal */}
      <AdminDocumentReviewModal
        open={reviewModalOpen}
        onClose={() => {
          setReviewModalOpen(false)
          setReviewDocs([])
          setReviewActiveDocId(undefined)
        }}
        documents={reviewDocs}
        activeDocId={reviewActiveDocId}
        onApprove={handleApprove}
        onReject={handleReject}
      />
    </PageTransition>
  )
}
