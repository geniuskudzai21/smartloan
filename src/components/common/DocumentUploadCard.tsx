import { useState, useRef, type DragEvent } from "react"
import {
  UploadCloud,
  FileText,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { StatusBadge } from "./StatusBadge"
import type { DocumentType, KYCStatus } from "@/types/database.types"

interface CurrentDoc {
  status: KYCStatus
  file_name?: string
  file_size_bytes?: number
  rejection_reason?: string | null
}

interface DocumentUploadCardProps {
  documentType: DocumentType
  currentDoc?: CurrentDoc | null
  onUpload: (file: File) => Promise<void>
  disabled?: boolean
}

const documentLabels: Record<DocumentType, string> = {
  national_id: "National ID",
  passport: "Passport",
  proof_of_residence: "Proof of Residence",
  pay_slip: "Pay Slip",
  bank_statement: "Bank Statement",
  utility_bill: "Utility Bill",
  business_license: "Business License",
  other: "Other Document",
}

const documentHints: Record<DocumentType, string> = {
  national_id: "PDF or image, max 5MB",
  passport: "PDF or image, max 5MB",
  proof_of_residence: "Utility bill or bank statement, max 5MB",
  pay_slip: "PDF, max 5MB",
  bank_statement: "PDF, max 10MB",
  utility_bill: "PDF or image, max 5MB",
  business_license: "PDF or image, max 5MB",
  other: "PDF or image, max 10MB",
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function badgeStatusFromKYC(status: KYCStatus): "approved" | "rejected" | "under_review" | "pending" {
  if (status === "approved") return "approved"
  if (status === "rejected") return "rejected"
  if (status === "under_review") return "under_review"
  return "pending"
}

export function DocumentUploadCard({
  documentType,
  currentDoc,
  onUpload,
  disabled = false,
}: DocumentUploadCardProps) {
  const [isDragOver, setIsDragOver] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [uploadFileName, setUploadFileName] = useState<string | null>(null)
  const [showRejection, setShowRejection] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const isRejected =
    currentDoc?.status === "rejected"
  const isApproved = currentDoc?.status === "approved"
  const isUnderReview = currentDoc?.status === "under_review" || currentDoc?.status === "pending"
  const hasDoc = !!currentDoc

  async function handleFile(file: File) {
    if (disabled || isUploading) return
    setIsUploading(true)
    setUploadFileName(file.name)
    setUploadProgress(0)

    const interval = setInterval(() => {
      setUploadProgress((prev) => Math.min(prev + 10, 90))
    }, 200)

    try {
      await onUpload(file)
      clearInterval(interval)
      setUploadProgress(100)
    } catch {
      clearInterval(interval)
      setUploadProgress(0)
    } finally {
      setTimeout(() => {
        setIsUploading(false)
        setUploadFileName(null)
        setUploadProgress(0)
      }, 500)
    }
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault()
    setIsDragOver(false)
    const file = e.dataTransfer.files[0]
    if (file) handleFile(file)
  }

  function handleDragOver(e: DragEvent<HTMLDivElement>) {
    e.preventDefault()
    setIsDragOver(true)
  }

  function handleDragLeave() {
    setIsDragOver(false)
  }

  function handleInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (file) handleFile(file)
    e.target.value = ""
  }

  return (
    <div
      className={cn(
        "relative rounded-xl border-2 border-dashed p-5 transition-all duration-200",
        isDragOver && "border-accent bg-accent-soft",
        isUploading && "border-accent",
        isApproved && "border-solid border-success bg-success/5",
        isRejected && "border-solid border-destructive bg-destructive/5",
        !isUploading && !isApproved && !isRejected && !isDragOver && "border-border",
        disabled && "pointer-events-none opacity-50",
      )}
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".pdf,.png,.jpg,.jpeg"
        className="hidden"
        onChange={handleInputChange}
      />

      {/* Empty state */}
      {!isUploading && !hasDoc && (
        <div
          className="flex cursor-pointer flex-col items-center gap-3 py-4"
          onClick={() => inputRef.current?.click()}
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-accent-soft">
            <UploadCloud className="h-6 w-6 text-accent" />
          </div>
          <div className="text-center">
            <p className="text-sm font-medium text-foreground">
              {documentLabels[documentType]}
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Drag & drop or click to upload
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {documentHints[documentType]}
            </p>
          </div>
        </div>
      )}

      {/* Uploading state */}
      {isUploading && (
        <div className="space-y-3 py-2">
          <div className="flex items-center gap-3">
            <FileText className="h-8 w-8 text-accent" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-foreground">
                {uploadFileName}
              </p>
              <p className="text-xs text-muted-foreground">
                Uploading... {uploadProgress}%
              </p>
            </div>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-accent transition-all duration-300 ease-out"
              style={{ width: `${uploadProgress}%` }}
            />
          </div>
        </div>
      )}

      {/* Uploaded / Under Review */}
      {!isUploading && isUnderReview && hasDoc && (
        <div className="flex items-center gap-3 py-2">
          <FileText className="h-8 w-8 text-warning" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-foreground">
              {currentDoc.file_name ?? documentLabels[documentType]}
            </p>
            {currentDoc.file_size_bytes && (
              <p className="text-xs text-muted-foreground">
                {formatFileSize(currentDoc.file_size_bytes)}
              </p>
            )}
          </div>
          <StatusBadge
            status={badgeStatusFromKYC(currentDoc.status)}
            size="sm"
          />
        </div>
      )}

      {/* Approved state */}
      {!isUploading && isApproved && hasDoc && (
        <div className="flex items-center gap-3 py-2">
          <CheckCircle2 className="h-8 w-8 text-success" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-foreground">
              {currentDoc.file_name ?? documentLabels[documentType]}
            </p>
            {currentDoc.file_size_bytes && (
              <p className="text-xs text-muted-foreground">
                {formatFileSize(currentDoc.file_size_bytes)}
              </p>
            )}
          </div>
          <StatusBadge status="approved" size="sm" />
        </div>
      )}

      {/* Rejected state */}
      {!isUploading && isRejected && hasDoc && (
        <div className="space-y-3 py-2">
          <div className="flex items-center gap-3">
            <AlertTriangle className="h-8 w-8 text-destructive" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-foreground">
                {currentDoc.file_name ?? documentLabels[documentType]}
              </p>
              {currentDoc.file_size_bytes && (
                <p className="text-xs text-muted-foreground">
                  {formatFileSize(currentDoc.file_size_bytes)}
                </p>
              )}
            </div>
            <StatusBadge status="rejected" size="sm" />
          </div>

          {currentDoc.rejection_reason && (
            <div>
              <button
                type="button"
                onClick={() => setShowRejection(!showRejection)}
                className="text-xs font-medium text-destructive underline-offset-2 hover:underline"
              >
                {showRejection ? "Hide reason" : "Show reason"}
              </button>
              {showRejection && (
                <p className="mt-1 text-sm text-destructive">
                  {currentDoc.rejection_reason}
                </p>
              )}
            </div>
          )}

          <Button
            variant="outline"
            size="sm"
            onClick={() => inputRef.current?.click()}
            className="gap-2"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Re-upload
          </Button>
        </div>
      )}
    </div>
  )
}
