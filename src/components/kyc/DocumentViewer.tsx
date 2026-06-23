import { useEffect, useState } from "react"
import { X, FileText, Download, AlertCircle } from "lucide-react"
import { supabase } from "@/lib/supabase"
import type { KYCDocument } from "@/types/database.types"

interface DocumentViewerProps {
  open: boolean
  onClose: () => void
  document: KYCDocument | null
}

export function DocumentViewer({ open, onClose, document: doc }: DocumentViewerProps) {
  const [signedUrl, setSignedUrl] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open || !doc) return

    const docPath = doc.file_path

    async function fetchSignedUrl() {
      setLoading(true)
      setError(null)
      try {
        const { data, error: signError } = await supabase.storage
          .from("kyc-documents")
          .createSignedUrl(docPath, 3600)

        if (signError) throw signError
        setSignedUrl(data.signedUrl)
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load document")
      } finally {
        setLoading(false)
      }
    }

    fetchSignedUrl()
  }, [open, doc])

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

  if (!open || !doc) return null

  const isImage = doc.mime_type?.startsWith("image/")
  const isPdf = doc.mime_type === "application/pdf"

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="flex h-[90vh] w-full max-w-4xl flex-col rounded-xl border border-border bg-card shadow-2xl animate-scale-in">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <div className="flex items-center gap-3">
            <FileText className="h-5 w-5 text-muted-foreground" />
            <div>
              <p className="text-sm font-medium text-foreground">{doc.file_name}</p>
              <p className="text-xs text-muted-foreground capitalize">
                {doc.document_type.replace(/_/g, " ")}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {signedUrl && (
                  <a
                    href={signedUrl}
                    download={doc.file_name}
                    className="inline-flex h-8 items-center gap-2 rounded-md border border-input bg-background px-3 text-xs font-medium shadow-sm transition-all hover:bg-accent/10"
                  >
                    <Download className="h-4 w-4" />
                    Download
                  </a>
                )}
            <button
              onClick={onClose}
              className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Viewer */}
        <div className="flex flex-1 items-center justify-center overflow-auto bg-slate-100 p-4">
          {loading ? (
            <div className="flex flex-col items-center gap-3">
              <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent" />
              <p className="text-sm text-muted-foreground">Loading document...</p>
            </div>
          ) : error ? (
            <div className="flex flex-col items-center gap-3 text-center">
              <AlertCircle className="h-10 w-10 text-destructive" />
              <p className="text-sm font-medium text-destructive">{error}</p>
              <p className="text-xs text-muted-foreground">
                The document may have been removed or you may not have access.
              </p>
            </div>
          ) : isPdf ? (
            <iframe
              src={signedUrl ?? ""}
              className="h-full w-full rounded-lg border-0"
              title={doc.file_name}
            />
          ) : isImage ? (
            <img
              src={signedUrl ?? ""}
              alt={doc.file_name}
              className="max-h-full max-w-full rounded-lg object-contain"
            />
          ) : (
            <div className="flex flex-col items-center gap-3 text-center">
              <FileText className="h-12 w-12 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">
                Preview not available for this file type.
              </p>
              {signedUrl && (
                  <a
                    href={signedUrl}
                    download={doc.file_name}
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
    </div>
  )
}
