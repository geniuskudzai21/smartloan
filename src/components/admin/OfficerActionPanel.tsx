import { useState } from "react"
import { CheckCircle2, XCircle, UserCheck } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Select } from "@/components/ui/select"
import { ConfirmModal } from "@/components/common/ConfirmModal"
import { StatusBadge } from "@/components/common/StatusBadge"
import { toast } from "@/components/ui/use-toast"
import { cn } from "@/lib/utils"
import type { LoanApplication, Profile } from "@/types/database.types"

interface OfficerActionPanelProps {
  application: LoanApplication
  onStatusUpdate: (
    status: "approved" | "rejected",
    officerNotes: string,
  ) => Promise<void>
  officers: Profile[]
}

export function OfficerActionPanel({
  application,
  onStatusUpdate,
  officers,
}: OfficerActionPanelProps) {
  const [officerNotes, setOfficerNotes] = useState(application.officer_notes ?? "")
  const [approveModalOpen, setApproveModalOpen] = useState(false)
  const [rejectModalOpen, setRejectModalOpen] = useState(false)
  const [actionLoading, setActionLoading] = useState(false)
  const [selectedOfficer, setSelectedOfficer] = useState(
    application.reviewed_by ?? "",
  )

  const isFinalized =
    application.status === "approved" || application.status === "rejected"
  const isTerminal =
    application.status === "approved" ||
    application.status === "rejected" ||
    application.status === "disbursed"

  const handleApprove = async () => {
    setActionLoading(true)
    try {
      await onStatusUpdate("approved", officerNotes)
      toast({
        title: "Application approved",
        description: `Loan ${application.application_number ?? ""} has been approved.`,
        variant: "success",
      })
      setApproveModalOpen(false)
    } catch {
      toast({
        title: "Error",
        description: "Failed to update application status.",
        variant: "destructive",
      })
    } finally {
      setActionLoading(false)
    }
  }

  const handleReject = async () => {
    setActionLoading(true)
    try {
      await onStatusUpdate("rejected", officerNotes)
      toast({
        title: "Application rejected",
        description: `Loan ${application.application_number ?? ""} has been rejected.`,
        variant: "warning",
      })
      setRejectModalOpen(false)
    } catch {
      toast({
        title: "Error",
        description: "Failed to update application status.",
        variant: "destructive",
      })
    } finally {
      setActionLoading(false)
    }
  }

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <UserCheck className="h-4 w-4 text-accent" />
            Officer Action
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">Current Status</span>
            <StatusBadge status={application.status} size="sm" />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-muted-foreground">
              Assign to Officer
            </label>
            <Select
              value={selectedOfficer}
              onChange={(e) => setSelectedOfficer(e.target.value)}
              options={[
                { value: "", label: "Unassigned" },
                ...officers.map((o) => ({
                  value: o.id,
                  label: `${o.first_name ?? ""} ${o.last_name ?? ""}`,
                })),
              ]}
              disabled={isTerminal}
              placeholder="Select officer..."
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-muted-foreground">
              Decision Notes
            </label>
            <textarea
              value={officerNotes}
              onChange={(e) => setOfficerNotes(e.target.value)}
              placeholder="Add decision notes..."
              disabled={isTerminal}
              rows={4}
              className={cn(
                "w-full rounded-lg border border-input bg-background px-3 py-2 text-sm shadow-sm transition-colors",
                "placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring",
                "disabled:cursor-not-allowed disabled:opacity-50",
              )}
            />
          </div>

          {isFinalized ? (
            <div className="rounded-lg border border-border bg-muted/50 p-3">
              <p className="text-xs font-medium text-muted-foreground">
                Decision Summary
              </p>
              <div className="mt-1 space-y-1 text-sm">
                <p className="text-foreground">
                  {application.reviewed_by ? (
                    <>
                      Reviewed by{" "}
                      <span className="font-medium">
                        {application.reviewed_by}
                      </span>
                    </>
                  ) : (
                    "Reviewed"
                  )}
                </p>
                {application.reviewed_at && (
                  <p className="text-xs text-muted-foreground">
                    {new Date(application.reviewed_at).toLocaleString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                )}
                {application.officer_notes && (
                  <p className="mt-2 text-xs italic text-muted-foreground">
                    "{application.officer_notes}"
                  </p>
                )}
              </div>
            </div>
          ) : (
            <div className="flex gap-3">
              <Button
                variant="default"
                className="flex-1 bg-green-600 text-white hover:bg-green-700"
                onClick={() => setApproveModalOpen(true)}
                disabled={isTerminal}
              >
                <CheckCircle2 className="h-4 w-4" />
                Approve
              </Button>
              <Button
                variant="destructive"
                className="flex-1"
                onClick={() => setRejectModalOpen(true)}
                disabled={isTerminal}
              >
                <XCircle className="h-4 w-4" />
                Reject
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      <ConfirmModal
        open={approveModalOpen}
        onClose={() => setApproveModalOpen(false)}
        onConfirm={handleApprove}
        title="Approve Loan Application"
        description={`Approve this loan application for $${(application.loan_amount ?? 0).toLocaleString()}?`}
        confirmLabel="Approve"
        loading={actionLoading}
      />

      <ConfirmModal
        open={rejectModalOpen}
        onClose={() => setRejectModalOpen(false)}
        onConfirm={handleReject}
        title="Reject Loan Application"
        description="Reject this loan application? This cannot be undone."
        confirmLabel="Reject"
        variant="destructive"
        loading={actionLoading}
      />
    </>
  )
}
