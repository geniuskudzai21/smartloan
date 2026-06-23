import { useState, useRef, type DragEvent } from "react"
import {
  UploadCloud,
  FileText,
  CheckCircle2,
  XCircle,
  Smartphone,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

const PROVIDERS = ["EcoCash", "OneMoney", "InnBucks", "Other"] as const

interface StatementUploadCardProps {
  onUpload: (
    provider: string,
    file: File,
    periodFrom?: string,
    periodTo?: string,
  ) => Promise<{ success: boolean; error?: string }>
}

export function StatementUploadCard({ onUpload }: StatementUploadCardProps) {
  const [provider, setProvider] = useState("")
  const [periodFrom, setPeriodFrom] = useState("")
  const [periodTo, setPeriodTo] = useState("")
  const [isDragOver, setIsDragOver] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [file, setFile] = useState<File | null>(null)
  const [result, setResult] = useState<"success" | "error" | null>(null)
  const [errorMessage, setErrorMessage] = useState("")
  const inputRef = useRef<HTMLInputElement>(null)

  function reset() {
    setFile(null)
    setProgress(0)
    setIsUploading(false)
    setResult(null)
    setErrorMessage("")
  }

  async function handleFileUpload(f: File) {
    if (!provider) return
    setFile(f)
    setIsUploading(true)
    setProgress(0)
    setResult(null)

    const interval = setInterval(() => {
      setProgress((p) => Math.min(p + 8, 90))
    }, 200)

    try {
      const res = await onUpload(provider, f, periodFrom || undefined, periodTo || undefined)
      clearInterval(interval)
      if (res.success) {
        setProgress(100)
        setResult("success")
        setTimeout(() => reset(), 3000)
      } else {
        setResult("error")
        setErrorMessage(res.error ?? "Upload failed")
      }
    } catch {
      clearInterval(interval)
      setResult("error")
      setErrorMessage("Upload failed unexpectedly")
    } finally {
      setTimeout(() => setIsUploading(false), 500)
    }
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault()
    setIsDragOver(false)
    const f = e.dataTransfer.files[0]
    if (f) handleFileUpload(f)
  }

  function handleInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]
    if (f) handleFileUpload(f)
    e.target.value = ""
  }

  const canUpload = !!provider && !isUploading

  return (
    <div
      className={cn(
        "rounded-xl border-2 p-5 transition-all duration-200",
        isDragOver && "scale-[1.02] border-accent bg-accent-soft",
        isUploading && "border-accent",
        result === "success" && "border-solid border-success bg-success/5",
        result === "error" && "border-solid border-destructive bg-destructive/5",
        !isDragOver && !isUploading && !result && "border-border",
      )}
      onDrop={handleDrop}
      onDragOver={(e) => { e.preventDefault(); setIsDragOver(true) }}
      onDragLeave={() => setIsDragOver(false)}
    >
      <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold text-foreground">
        <Smartphone className="h-4 w-4 text-accent" />
        Upload Mobile Money Statement
      </h3>

      {/* Provider selector */}
      <div className="mb-4">
        <Label className="mb-1.5 block text-xs text-muted-foreground">
          Mobile Money Provider
        </Label>
        <div className="flex flex-wrap gap-2">
          {PROVIDERS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => { setProvider(p); setResult(null) }}
              className={cn(
                "rounded-lg border px-3 py-1.5 text-sm transition-all",
                provider === p
                  ? "border-accent bg-accent-soft text-accent"
                  : "border-border text-muted-foreground hover:border-accent/50 hover:text-foreground",
              )}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {/* Date range */}
      <div className="mb-4 grid grid-cols-2 gap-3">
        <div className="space-y-1">
          <Label htmlFor="period-from" className="text-xs text-muted-foreground">
            Period From
          </Label>
          <Input
            id="period-from"
            type="date"
            value={periodFrom}
            onChange={(e) => setPeriodFrom(e.target.value)}
            disabled={isUploading}
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="period-to" className="text-xs text-muted-foreground">
            Period To
          </Label>
          <Input
            id="period-to"
            type="date"
            value={periodTo}
            onChange={(e) => setPeriodTo(e.target.value)}
            disabled={isUploading}
          />
        </div>
      </div>

      {/* Upload zone */}
      {!isUploading && result !== "success" && (
        <div
          onClick={() => canUpload && inputRef.current?.click()}
          className={cn(
            "flex cursor-pointer flex-col items-center gap-2 rounded-lg border-2 border-dashed py-6 transition-colors",
            canUpload
              ? "border-border hover:border-accent"
              : "cursor-not-allowed border-muted opacity-50",
          )}
        >
          <UploadCloud className="h-8 w-8 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">
            {canUpload
              ? "Drag & drop or click to upload"
              : "Select a provider first"}
          </p>
          <p className="text-xs text-muted-foreground">
            PDF, CSV, or XLSX — max 10MB
          </p>
        </div>
      )}

      <input
        ref={inputRef}
        type="file"
        accept=".pdf,.csv,.xlsx"
        className="hidden"
        onChange={handleInputChange}
      />

      {/* Uploading progress */}
      {isUploading && (
        <div className="space-y-3 py-2">
          <div className="flex items-center gap-3">
            <FileText className="h-6 w-6 text-accent" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-foreground">
                {file?.name}
              </p>
              <p className="text-xs text-muted-foreground">
                Uploading & parsing... {progress}%
              </p>
            </div>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-accent transition-all duration-300 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}

      {/* Success state */}
      {result === "success" && (
        <div className="flex items-center gap-3 py-2">
          <CheckCircle2 className="h-6 w-6 text-success" />
          <p className="text-sm font-medium text-foreground">
            Statement uploaded and parsed successfully
          </p>
        </div>
      )}

      {/* Error state */}
      {result === "error" && (
        <div className="space-y-3 py-2">
          <div className="flex items-center gap-3">
            <XCircle className="h-6 w-6 text-destructive" />
            <p className="text-sm text-destructive">{errorMessage}</p>
          </div>
          <Button variant="outline" size="sm" onClick={reset}>
            Try Again
          </Button>
        </div>
      )}
    </div>
  )
}
