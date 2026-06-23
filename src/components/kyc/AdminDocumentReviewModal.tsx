import { useEffect, useState } from "react"
import { X, Download, AlertCircle, CheckCircle2, XCircle, FileText, ZoomIn } from "lucide-react"
import { supabase } from "@/lib/supabase"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { ConfirmModal } from "@/components/common/ConfirmModal"
import { toast } from "@/components/ui/use-toast"
import { cn } from "@/lib/utils"
import type { KYCDocument, Profile } from "@/types/database.types"

interface DocumentWithCustomer extends KYCDocument {
  customer?: Pick<Profile, "first_name" | "last_name" | "email" | "avatar_url">
}

interface AdminDocumentReviewModalProps {
  open: boolean
  onClose: () => void
  documents: DocumentWithCustomer[]
  activeDocId?: string
  onApprove: (docId: string) => Promise<void>
  onReject: (docId: string, reason: string) => Promise<void>
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  })
}

const DOCUMENT_TYPE_LABELS: Record<string, string> = {
  national_id: "National ID",
  passport: "Passport",
  proof_of_residence: "Proof of Residence",
  pay_slip: "Payslip",
  bank_statement: "Bank Statement",
  utility_bill: "Utility Bill",
  business_license: "Business License",
  other: "Other",
}

export function AdminDocumentReviewModal({
  open,
  onClose,
  documents,
  activeDocId,
  onApprove,
  onReject,
}: AdminDocumentReviewModalProps) {
  const [activeTab, setActiveTab] = useState(activeDocId ?? documents[0]?.id ?? "")
  const [signedUrls, setSignedUrls] = useState<Record<string, string>>({})
  const [loadingUrls, setLoadingUrls] = useState<Record<string, boolean>>({})
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [zoomImage, setZoomImage] = useState(false)

  const [rejectModalOpen, setRejectModalOpen] = useState(false)
  const [rejectionReason, setRejectionReason] = useState("")
  const [actionLoading, setActionLoading] = useState(false)

  useEffect(() => {
    if (activeDocId && documents.some((d) => d.id === activeDocId)) {
      setActiveTab(activeDocId)
    }
  }, [activeDocId, documents])

  useEffect(() => {
    if (!open) return

    function handleEscape(e: KeyboardEvent) {
      if (e.key === "Escape") onClose()
    }
    document.addEventListener("keydown", handleEscape)
    document.body.style.overflow = "hidden"

    return () => {
      document.removeEventListener("keydown", handleEscape)
      document.body.style.overflow = ""
    }
  }, [open, onClose])

  useEffect(() => {
    if (!open) return

    for (const doc of documents) {
      if (signedUrls[doc.id]) continue

      setLoadingUrls((prev) => ({ ...prev, [doc.id]: true }))

      supabase.storage
        .from("kyc-documents")
        .createSignedUrl(doc.file_path, 3600)
        .then(({ data, error }) => {
          if (error) {
            setErrors((prev) => ({ ...prev, [doc.id]: error.message }))
          } else {
            setSignedUrls((prev) => ({ ...prev, [doc.id]: data.signedUrl }))
          }
        })
        .catch((err) => {
          setErrors((prev) => ({ ...prev, [doc.id]: err.message }))
        })
        .finally(() => {
          setLoadingUrls((prev) => ({ ...prev, [doc.id]: false }))
        })
    }
  }, [open, documents])

  const activeDoc = documents.find((d) => d.id === activeTab)
  const signedUrl = activeDoc ? signedUrls[activeDoc.id] : null
  const isLoadingUrl = activeDoc ? loadingUrls[activeDoc.id] : false
  const urlError = activeDoc ? errors[activeDoc.id] : null

  const isImage = activeDoc?.mime_type?.startsWith("image/")
  const isPdf = activeDoc?.mime_type === "application/pdf"

  const handleApprove = async () => {
    if (!activeDoc) return
    setActionLoading(true)
    try {
      await onApprove(activeDoc.id)
      toast({
        title: "Document approved",
        description: `${DOCUMENT_TYPE_LABELS[activeDoc.document_type] ?? activeDoc.document_type} has been approved.`,
        variant: "success",
      })
    } catch {
      toast({
        title: "Error",
        description: "Failed to approve document.",
        variant: "destructive",
      })
    } finally {
      setActionLoading(false)
    }
  }

  const handleReject = async () => {
    if (!activeDoc || !rejectionReason.trim()) return
    setActionLoading(true)
    try {
      await onReject(activeDoc.id, rejectionReason.trim())
      setRejectModalOpen(false)
      setRejectionReason("")
      toast({
        title: "Document rejected",
        description: `${DOCUMENT_TYPE_LABELS[activeDoc.document_type] ?? activeDoc.document_type} has been rejected.`,
        variant: "warning",
      })
    } catch {
      toast({
        title: "Error",
        description: "Failed to reject document.",
        variant: "destructive",
      })
    } finally {
      setActionLoading(false)
    }
  }

  if (!open) return null

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose()
        }}
      >
        <div className="flex h-[90vh] w-full max-w-5xl flex-col rounded-xl border border-border bg-card shadow-2xl animate-scale-in">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <div className="flex items-center gap-3 min-w-0">
              <FileText className="h-5 w-5 shrink-0 text-muted-foreground" />
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-foreground">
                  {activeDoc?.file_name ?? "Document Review"}
                </p>
                {activeDoc?.customer && (
                  <p className="text-xs text-muted-foreground">
                    {activeDoc.customer.first_name} {activeDoc.customer.last_name}
                  </p>
                )}
              </div>
            </div>
            <button
              onClick={onClose}
              className="shrink-0 rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Body */}
          <div className="flex flex-1 overflow-hidden">
            {/* Document tabs + viewer */}
            <div className="flex flex-1 flex-col overflow-hidden">
              {documents.length > 1 && (
                <div className="border-b border-border px-4 py-2">
                  <Tabs value={activeTab} onValueChange={setActiveTab}>
                    <TabsList className="w-full overflow-x-auto">
                      {documents.map((doc) => (
                        <TabsTrigger key={doc.id} value={doc.id} className="whitespace-nowrap text-xs">
                          {DOCUMENT_TYPE_LABELS[doc.document_type] ?? doc.document_type.replace(/_/g, " ")}
                        </TabsTrigger>
                      ))}
                    </TabsList>
                  </Tabs>
                </div>
              )}

              <div className="flex flex-1 items-center justify-center overflow-auto bg-slate-100 p-4">
                {isLoadingUrl ? (
                  <div className="flex flex-col items-center gap-3">
                    <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent" />
                    <p className="text-sm text-muted-foreground">Loading document...</p>
                  </div>
                ) : urlError ? (
                  <div className="flex flex-col items-center gap-3 text-center">
                    <AlertCircle className="h-10 w-10 text-destructive" />
                    <p className="text-sm font-medium text-destructive">{urlError}</p>
                  </div>
                ) : isPdf ? (
                  <iframe
                    src={signedUrl ?? ""}
                    className="h-full w-full rounded-lg border-0"
                    title={activeDoc?.file_name}
                  />
                ) : isImage ? (
                  <img
                    src={signedUrl ?? ""}
                    alt={activeDoc?.file_name}
                    onClick={() => setZoomImage(!zoomImage)}
                    className={cn(
                      "cursor-zoom-in rounded-lg object-contain transition-all duration-200",
                      zoomImage ? "max-h-none max-w-none" : "max-h-[70vh] max-w-full",
                    )}
                  />
                ) : (
                  <div className="flex flex-col items-center gap-3 text-center">
                    <FileText className="h-12 w-12 text-muted-foreground" />
                    <p className="text-sm text-muted-foreground">Preview not available for this file type.</p>
                    {signedUrl && (
                      <a
                        href={signedUrl}
                        download={activeDoc?.file_name}
                        className="inline-flex h-9 items-center gap-2 rounded-md border border-input bg-background px-4 text-sm font-medium shadow-sm transition-all hover:bg-accent/10"
                      >
                        <Download className="h-4 w-4" />
                        Download to view
                      </a>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Metadata sidebar */}
            {activeDoc && (
              <div className="hidden w-64 shrink-0 border-l border-border p-4 sm:block">
                <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Document Info
                </h4>
                <div className="space-y-3">
                  <div>
                    <p className="text-xs text-muted-foreground">Type</p>
                    <p className="text-sm font-medium text-foreground capitalize">
                      {DOCUMENT_TYPE_LABELS[activeDoc.document_type] ?? activeDoc.document_type.replace(/_/g, " ")}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Uploaded</p>
                    <p className="text-sm text-foreground">{formatDate(activeDoc.created_at)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">File Size</p>
                    <p className="text-sm text-foreground">{formatFileSize(activeDoc.file_size_bytes)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Customer</p>
                    <p className="text-sm text-foreground">
                      {activeDoc.customer
                        ? `${activeDoc.customer.first_name ?? ""} ${activeDoc.customer.last_name ?? ""}`
                        : "—"}
                    </p>
                    {activeDoc.customer?.email && (
                      <p className="truncate text-xs text-muted-foreground">{activeDoc.customer.email}</p>
                    )}
                  </div>

                  {isImage && (
                    <button
                      onClick={() => setZoomImage(!zoomImage)}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:text-primary-light transition-colors"
                    >
                      <ZoomIn className="h-3.5 w-3.5" />
                      {zoomImage ? "Reset zoom" : "Zoom in"}
                    </button>
                  )}
                </div>

                <div className="mt-6 space-y-2">
                  <Button
                    variant="default"
                    className="w-full bg-green-600 text-white hover:bg-green-700"
                    onClick={handleApprove}
                    disabled={actionLoading || activeDoc.status === "approved"}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Approve
                  </Button>
                  <Button
                    variant="destructive"
                    className="w-full"
                    onClick={() => setRejectModalOpen(true)}
                    disabled={actionLoading || activeDoc.status === "rejected"}
                  >
                    <XCircle className="h-4 w-4" />
                    Reject
                  </Button>
                </div>
              </div>
            )}
          </div>

          {/* Mobile footer with actions */}
          {activeDoc && (
            <div className="flex items-center justify-end gap-3 border-t border-border px-4 py-3 sm:hidden">
              <Button
                variant="default"
                className="bg-green-600 text-white hover:bg-green-700"
                size="sm"
                onClick={handleApprove}
                disabled={actionLoading || activeDoc.status === "approved"}
              >
                <CheckCircle2 className="h-4 w-4" />
                Approve
              </Button>
              <Button
                variant="destructive"
                size="sm"
                onClick={() => setRejectModalOpen(true)}
                disabled={actionLoading || activeDoc.status === "rejected"}
              >
                <XCircle className="h-4 w-4" />
                Reject
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Reject confirmation modal */}
      <ConfirmModal
        open={rejectModalOpen}
        onClose={() => {
          setRejectModalOpen(false)
          setRejectionReason("")
        }}
        onConfirm={handleReject}
        title="Reject Document"
        description="Provide a reason for rejection. This will be shared with the applicant."
        confirmLabel="Reject Document"
        variant="destructive"
        loading={actionLoading}
        confirmDisabled={!rejectionReason.trim()}
      >
        <div className="mb-4">
          <label className="mb-1 block text-xs font-medium text-muted-foreground">
            Rejection Reason <span className="text-destructive">*</span>
          </label>
          <textarea
            value={rejectionReason}
            onChange={(e) => setRejectionReason(e.target.value)}
            placeholder="Describe why this document was rejected..."
            rows={3}
            className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
          />
        </div>
      </ConfirmModal>
    </>
  )
}
