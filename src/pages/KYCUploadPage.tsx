import {
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  Loader2,
} from "lucide-react"
import { PageTransition } from "@/components/common/PageTransition"
import { StatusBadge } from "@/components/common/StatusBadge"
import { DocumentUploadCard } from "@/components/common/DocumentUploadCard"
import { KYCProgressRing } from "@/components/kyc/KYCProgressRing"
import { useKYCDocuments } from "@/hooks/useKYCDocuments"
import type { DocumentType } from "@/types/database.types"

const REQUIRED_DOCS: DocumentType[] = [
  "national_id",
  "pay_slip",
  "utility_bill",
  "bank_statement",
  "proof_of_residence",
]

export default function KYCUploadPage() {
  const { documents, loading, upload, getDocStatus, refetch } = useKYCDocuments()

  const totalRequired = REQUIRED_DOCS.length
  const approvedCount = documents.filter((d) => d.status === "approved").length
  const rejectedCount = documents.filter((d) => d.status === "rejected").length
  const underReviewCount = documents.filter(
    (d) => d.status === "under_review" || d.status === "pending",
  ).length
  const uploadedCount = approvedCount + underReviewCount + rejectedCount
  const percentage = Math.round((approvedCount / totalRequired) * 100)

  if (loading) {
    return (
      <PageTransition>
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-6 w-6 animate-spin text-accent" />
        </div>
      </PageTransition>
    )
  }

  return (
    <PageTransition>
      <div className="space-y-6">
        {/* Progress header */}
        <div className="flex flex-col gap-6 rounded-xl border border-border bg-card p-6 sm:flex-row sm:items-center">
          <KYCProgressRing percentage={percentage} size={140} strokeWidth={10} />
          <div className="flex-1 space-y-2">
            <h2 className="text-xl font-semibold text-foreground">
              KYC Verification
            </h2>
            <p className="text-sm text-muted-foreground">
              Upload the required documents to verify your identity. Documents
              are reviewed by our team within 24 hours.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <CheckCircle2 className="h-3.5 w-3.5 text-success" />
                <span>
                  {approvedCount} of {totalRequired} approved
                </span>
              </div>
              {underReviewCount > 0 && (
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-warning" />
                  <span>{underReviewCount} under review</span>
                </div>
              )}
              {rejectedCount > 0 && (
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <AlertTriangle className="h-3.5 w-3.5 text-destructive" />
                  <span>{rejectedCount} need re-upload</span>
                </div>
              )}
            </div>
          </div>
          {/* Overall status badge */}
          <div className="shrink-0">
            {percentage === 100 ? (
              <StatusBadge status="kyc_successful" size="lg" />
            ) : rejectedCount > 0 ? (
              <StatusBadge status="rejected" size="lg" />
            ) : uploadedCount > 0 ? (
              <StatusBadge status="under_review" size="lg" />
            ) : (
              <StatusBadge status="pending" size="lg" />
            )}
          </div>
        </div>

        {/* Document grid */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {REQUIRED_DOCS.map((docType) => (
            <DocumentUploadCard
              key={docType}
              documentType={docType}
              currentDoc={getDocStatus(docType)}
              onUpload={async (file) => {
                await upload(docType, file)
                await refetch()
              }}
            />
          ))}
        </div>

        {/* Info footer */}
        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 h-5 w-5 text-accent" />
            <div className="space-y-1 text-sm text-muted-foreground">
              <p className="font-medium text-foreground">Why KYC?</p>
              <p>
                Know Your Customer (KYC) verification helps us confirm your
                identity, prevent fraud, and comply with financial regulations.
                Your documents are encrypted and securely stored.
              </p>
            </div>
          </div>
        </div>
      </div>
    </PageTransition>
  )
}
