import { useState, useEffect, useRef, useCallback } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import {
  Headphones,
  MessageSquare,
  UploadCloud,
  Loader2,
  LifeBuoy,
  ChevronRight,
  Paperclip,
  FileText,
} from "lucide-react"
import { useAuthStore } from "@/store/authStore"
import {
  createTicket,
  getMyTickets,
  getTicketMessages,
  uploadAttachment,
} from "@/lib/api/support"
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from "@/components/ui/accordion"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { Select } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Dialog } from "@/components/ui/dialog"
import { Separator } from "@/components/ui/separator"
import { PageTransition } from "@/components/common/PageTransition"
import { EmptyState } from "@/components/common/EmptyState"
import { toast } from "@/components/ui/use-toast"
import { cn } from "@/lib/utils"
import type { SupportTicket, TicketMessage } from "@/types/database.types"

const ticketSchema = z.object({
  subject: z.string().min(1, "Subject is required").max(100),
  category: z.enum(
    ["loan_applications", "kyc", "repayments", "account", "technical"],
    { message: "Please select a category" },
  ),
  description: z
    .string()
    .min(20, "Description must be at least 20 characters"),
})

type TicketFormData = z.infer<typeof ticketSchema>

const CATEGORIES = [
  { value: "all", label: "All" },
  { value: "loan_applications", label: "Loan Applications" },
  { value: "kyc", label: "KYC" },
  { value: "repayments", label: "Repayments" },
  { value: "account", label: "Account" },
  { value: "technical", label: "Technical" },
] as const

const CATEGORY_OPTIONS = [
  { value: "loan_applications", label: "Loan Applications" },
  { value: "kyc", label: "KYC" },
  { value: "repayments", label: "Repayments" },
  { value: "account", label: "Account" },
  { value: "technical", label: "Technical" },
]

const STATUS_STYLES: Record<string, string> = {
  open: "bg-blue-100 text-blue-700 border-blue-200",
  in_progress: "bg-amber-100 text-amber-700 border-amber-200",
  resolved: "bg-green-100 text-green-700 border-green-200",
  closed: "bg-gray-100 text-gray-500 border-gray-200",
}

const FAQ_ITEMS = [
  { id: "la1", category: "loan_applications", question: "How long does the loan application process take?", answer: "Most applications are processed within 24-48 hours after submission. Once all required documents are received, our AI assessment system evaluates your application in minutes. Final approval and disbursement typically takes 1-3 business days depending on verification requirements." },
  { id: "la2", category: "loan_applications", question: "What documents do I need to apply for a loan?", answer: "You'll need a valid government-issued ID (passport, national ID, or driver's license), proof of income (recent pay slips or bank statements), proof of residence (utility bill or bank statement), and your mobile money account details for disbursement." },
  { id: "la3", category: "loan_applications", question: "Can I apply for multiple loans at once?", answer: "You can only have one active loan application at a time. However, once an existing loan is fully repaid, you may submit a new application. Multiple active loans are reviewed on a case-by-case basis." },
  { id: "la4", category: "loan_applications", question: "How is my loan amount determined?", answer: "Your loan amount is determined based on your monthly income, existing financial obligations, credit history, and our AI risk assessment. Loan amounts range from $100 to $50,000 depending on eligibility." },
  { id: "la5", category: "loan_applications", question: "Can I cancel my application after submitting?", answer: "Yes, you can cancel a submitted application as long as it has not been approved yet. Visit the application details page and use the cancel option. Once approved, the cancellation must be requested through support." },
  { id: "kyc1", category: "kyc", question: "What is KYC and why is it required?", answer: "KYC (Know Your Customer) is a mandatory verification process required by financial regulations. It helps us confirm your identity, prevent fraud, and comply with anti-money laundering laws. You must complete KYC before a loan can be disbursed." },
  { id: "kyc2", category: "kyc", question: "How do I upload my KYC documents?", answer: "Navigate to the KYC section from your dashboard. You'll be prompted to upload a clear photo or scan of your ID document and a proof of residence. Accepted formats are JPEG, PNG, and PDF, with a maximum file size of 5MB per document." },
  { id: "kyc3", category: "kyc", question: "How long does KYC verification take?", answer: "KYC verification typically takes 24-48 hours. Our team reviews your documents manually to ensure authenticity. You'll receive a notification once your KYC status is updated." },
  { id: "kyc4", category: "kyc", question: "What types of ID are accepted?", answer: "We accept valid government-issued IDs including passports, national identity cards, and driver's licenses. The document must be current (not expired) and clearly show your full name, photo, date of birth, and signature." },
  { id: "kyc5", category: "kyc", question: "My KYC was rejected. What should I do?", answer: "If your KYC was rejected, check the rejection reason provided. Common issues include blurry images, expired documents, or mismatched information. Upload a corrected version of the document and resubmit. Contact support if you need clarification." },
  { id: "rp1", category: "repayments", question: "How do I make a repayment?", answer: "You can make repayments through your mobile money account. Navigate to the repayment section in your dashboard, select the loan you wish to repay, and follow the instructions. We'll provide the payment reference number and mobile money paybill details." },
  { id: "rp2", category: "repayments", question: "Can I repay my loan early?", answer: "Yes, early repayment is allowed with no prepayment penalties. You can pay off your entire outstanding balance at any time. Interest will only be charged up to the date of early repayment." },
  { id: "rp3", category: "repayments", question: "What happens if I miss a payment?", answer: "Missed payments will incur a late fee and may affect your credit score. We'll send reminders before the due date. If you're experiencing financial difficulty, please contact us immediately to discuss a possible repayment plan extension." },
  { id: "rp4", category: "repayments", question: "How can I view my repayment schedule?", answer: "Your repayment schedule is available in the loan details section of your dashboard. It shows each installment's due date, principal amount, interest portion, and remaining balance. You can also download a PDF version." },
  { id: "rp5", category: "repayments", question: "Can I change my repayment date?", answer: "Repayment dates are set at loan approval and are based on your disbursement date. If you need to change the date, please contact support. Changes may be accommodated in certain circumstances." },
  { id: "ac1", category: "account", question: "How do I update my personal information?", answer: "Go to your Profile & Settings page from the dashboard. You can update your name, phone number, date of birth, gender, and address. Changes to your email require contacting support for security reasons." },
  { id: "ac2", category: "account", question: "I forgot my password. How do I reset it?", answer: "Click 'Forgot Password' on the login page. Enter your registered email address, and we'll send you a password reset link. The link expires after 1 hour for security purposes." },
  { id: "ac3", category: "account", question: "How do I close my account?", answer: "To close your account, visit the Danger Zone tab in your Profile & Settings page. Please note that all active loans must be fully repaid before account closure. This action is irreversible." },
  { id: "ac4", category: "account", question: "Can I have multiple accounts?", answer: "No, each user is allowed only one account. Multiple accounts are not permitted and may result in suspension. If you need to change account details, please update your existing profile." },
  { id: "ac5", category: "account", question: "How do I change my email address?", answer: "Email changes require additional security verification. Please submit a support ticket with your request, and our team will guide you through the verification process to update your email." },
  { id: "tc1", category: "technical", question: "Which browsers are supported?", answer: "Our platform supports the latest versions of Google Chrome, Mozilla Firefox, Safari, and Microsoft Edge. For the best experience, please ensure your browser is updated to the latest version." },
  { id: "tc2", category: "technical", question: "Why am I not receiving notifications?", answer: "Check that notifications are enabled in your browser settings and that you haven't disabled them for our site. Also verify your notification preferences in the Profile & Settings page. Email notifications check your spam folder." },
  { id: "tc3", category: "technical", question: "The app is not loading properly. What should I do?", answer: "First, try clearing your browser cache and cookies. If the issue persists, try a different browser or switch to incognito mode. Ensure you have a stable internet connection. Contact support if the problem continues." },
  { id: "tc4", category: "technical", question: "How do I enable two-factor authentication?", answer: "Two-factor authentication (2FA) is coming soon. We're currently working on implementing this security feature and will notify all users once it's available." },
  { id: "tc5", category: "technical", question: "Is my data secure?", answer: "Yes, we use industry-standard encryption protocols (SSL/TLS) for all data transmission. Your personal and financial information is stored securely using Supabase's encrypted infrastructure. We comply with data protection regulations and never share your data with third parties without consent." },
]

function TicketStatusBadge({ status }: { status: string }) {
  const label = status.replace(/_/g, " ")
  return (
    <Badge
      variant="outline"
      className={STATUS_STYLES[status] ?? "bg-gray-100 text-gray-500 border-gray-200"}
    >
      {label}
    </Badge>
  )
}

export default function SupportPage() {
  const { user } = useAuthStore()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [activeCategory, setActiveCategory] = useState("all")
  const [tickets, setTickets] = useState<SupportTicket[]>([])
  const [ticketsLoading, setTicketsLoading] = useState(true)
  const [attachmentFile, setAttachmentFile] = useState<File | null>(null)
  const [selectedTicket, setSelectedTicket] = useState<SupportTicket | null>(null)
  const [ticketMessages, setTicketMessages] = useState<TicketMessage[]>([])
  const [dialogOpen, setDialogOpen] = useState(false)
  const [messagesLoading, setMessagesLoading] = useState(false)

  const form = useForm<TicketFormData>({
    resolver: zodResolver(ticketSchema),
    defaultValues: {
      subject: "",
      category: undefined,
      description: "",
    },
  })

  const [submitting, setSubmitting] = useState(false)

  const loadTickets = useCallback(async () => {
    if (!user) return
    setTicketsLoading(true)
    try {
      const data = await getMyTickets(user.id)
      setTickets(data)
    } catch {
      toast({
        title: "Error",
        description: "Failed to load tickets.",
        variant: "destructive",
      })
    } finally {
      setTicketsLoading(false)
    }
  }, [user])

  useEffect(() => {
    loadTickets()
  }, [loadTickets])

  const onSubmit = async (data: TicketFormData) => {
    if (!user) return
    setSubmitting(true)
    try {
      let attachmentUrl: string | null = null
      if (attachmentFile) {
        attachmentUrl = await uploadAttachment(user.id, attachmentFile)
      }

      await createTicket({
        user_id: user.id,
        subject: data.subject,
        category: data.category,
        description: data.description,
        attachment_url: attachmentUrl,
        status: "open",
      })

      toast({
        title: "Ticket submitted! We'll respond within 24 hours",
        variant: "success",
      })
      form.reset()
      setAttachmentFile(null)
      if (fileInputRef.current) fileInputRef.current.value = ""
      await loadTickets()
    } catch {
      toast({
        title: "Error",
        description: "Failed to submit ticket. Please try again.",
        variant: "destructive",
      })
    } finally {
      setSubmitting(false)
    }
  }

  const handleViewTicket = async (ticket: SupportTicket) => {
    setSelectedTicket(ticket)
    setDialogOpen(true)
    setMessagesLoading(true)
    try {
      const messages = await getTicketMessages(ticket.id)
      setTicketMessages(messages)
    } catch {
      setTicketMessages([])
    } finally {
      setMessagesLoading(false)
    }
  }

  const filteredFAQs =
    activeCategory === "all"
      ? FAQ_ITEMS
      : FAQ_ITEMS.filter((faq) => faq.category === activeCategory)

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr)
    return d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })
  }

  const formatShortDate = (dateStr: string) => {
    const d = new Date(dateStr)
    return d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    })
  }

  return (
    <PageTransition>
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <Headphones className="h-8 w-8 text-primary" />
          <h1 className="text-2xl font-bold text-foreground">
            Support & Help
          </h1>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="animate-fade-in-up space-y-4">
            <div>
              <h2 className="text-lg font-semibold text-foreground mb-3">
                Frequently Asked Questions
              </h2>
              <div className="flex flex-wrap gap-2">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat.value}
                    onClick={() => setActiveCategory(cat.value)}
                    className={cn(
                      "inline-flex items-center rounded-full px-3 py-1.5 text-xs font-medium transition-colors",
                      activeCategory === cat.value
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted text-muted-foreground hover:bg-muted/80",
                    )}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            </div>

            <Card>
              <CardContent className="pt-6">
                <Accordion type="single">
                  {filteredFAQs.map((faq) => (
                    <AccordionItem key={faq.id} value={faq.id}>
                      <AccordionTrigger className="text-left">
                        {faq.question}
                      </AccordionTrigger>
                      <AccordionContent>{faq.answer}</AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>

                {filteredFAQs.length === 0 && (
                  <p className="text-sm text-muted-foreground py-8 text-center">
                    No FAQs found for this category.
                  </p>
                )}
              </CardContent>
            </Card>
          </div>

          <div className="animate-fade-in-up animation-delay-200">
            <Card>
              <CardHeader>
                <CardTitle>Raise a Ticket</CardTitle>
                <CardDescription>
                  Can't find what you're looking for? Submit a ticket and our
                  team will get back to you.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form
                  onSubmit={form.handleSubmit(onSubmit)}
                  className="space-y-4"
                >
                  <div className="space-y-2">
                    <Label htmlFor="subject">Subject</Label>
                    <div className="relative">
                      <MessageSquare className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        id="subject"
                        className="pl-9"
                        placeholder="Brief summary of your issue"
                        {...form.register("subject")}
                        hasError={!!form.formState.errors.subject}
                      />
                    </div>
                    {form.formState.errors.subject && (
                      <p className="text-xs text-destructive">
                        {form.formState.errors.subject.message}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="category">Category</Label>
                    <Select
                      id="category"
                      options={CATEGORY_OPTIONS}
                      placeholder="Select a category"
                      {...form.register("category")}
                      hasError={!!form.formState.errors.category}
                    />
                    {form.formState.errors.category && (
                      <p className="text-xs text-destructive">
                        {form.formState.errors.category.message}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="description">Description</Label>
                    <Textarea
                      id="description"
                      placeholder="Describe your issue in detail (min. 20 characters)"
                      rows={5}
                      {...form.register("description")}
                      hasError={!!form.formState.errors.description}
                    />
                    {form.formState.errors.description && (
                      <p className="text-xs text-destructive">
                        {form.formState.errors.description.message}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label>Attachment (optional)</Label>
                    <div
                      className={cn(
                        "flex items-center gap-3 rounded-lg border border-dashed border-input p-3 transition-colors",
                        attachmentFile
                          ? "bg-accent-soft border-accent"
                          : "hover:border-muted-foreground/30",
                      )}
                    >
                      <UploadCloud className="h-5 w-5 shrink-0 text-muted-foreground" />
                      {attachmentFile ? (
                        <div className="flex-1 flex items-center gap-2 min-w-0">
                          <Paperclip className="h-4 w-4 shrink-0 text-muted-foreground" />
                          <span className="text-sm truncate">
                            {attachmentFile.name}
                          </span>
                          <span className="text-xs text-muted-foreground shrink-0">
                            ({(attachmentFile.size / 1024 / 1024).toFixed(1)}MB)
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setAttachmentFile(null)
                              if (fileInputRef.current)
                                fileInputRef.current.value = ""
                            }}
                            className="text-xs text-destructive hover:underline shrink-0"
                          >
                            Remove
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="flex-1 text-sm text-muted-foreground text-left hover:text-foreground"
                        >
                          Click to upload a file (max 5MB)
                        </button>
                      )}
                      <input
                        ref={fileInputRef}
                        type="file"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0]
                          if (file) {
                            if (file.size > 5 * 1024 * 1024) {
                              toast({
                                title: "File too large",
                                description: "Maximum file size is 5MB.",
                                variant: "destructive",
                              })
                              return
                            }
                            setAttachmentFile(file)
                          }
                        }}
                      />
                    </div>
                  </div>

                  <Button
                    type="submit"
                    className="w-full"
                    disabled={submitting}
                  >
                    {submitting ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : null}
                    {submitting ? "Submitting..." : "Submit Ticket"}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>
        </div>

        <div className="animate-fade-in-up animation-delay-300">
          <div className="flex items-center gap-3 mb-4">
            <FileText className="h-5 w-5 text-primary" />
            <h2 className="text-lg font-semibold text-foreground">
              My Tickets
            </h2>
          </div>

          {ticketsLoading ? (
            <Card>
              <CardContent className="pt-6">
                <div className="space-y-4">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <div key={i} className="flex items-center gap-4 animate-pulse">
                      <div className="h-4 w-16 rounded bg-muted" />
                      <div className="h-4 flex-1 rounded bg-muted" />
                      <div className="h-4 w-24 rounded bg-muted" />
                      <div className="h-5 w-20 rounded-full bg-muted" />
                      <div className="h-4 w-24 rounded bg-muted" />
                      <div className="h-8 w-16 rounded bg-muted" />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          ) : tickets.length === 0 ? (
            <Card>
              <CardContent className="pt-6">
                <EmptyState
                  icon={LifeBuoy}
                  title="No tickets yet"
                  description="Submit a ticket above if you need help"
                />
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="pt-6 p-0">
                <div className="rounded-xl border border-border overflow-hidden">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-border bg-muted/50">
                        <th className="text-left text-xs font-medium text-muted-foreground px-4 py-3">
                          Ticket #
                        </th>
                        <th className="text-left text-xs font-medium text-muted-foreground px-4 py-3">
                          Subject
                        </th>
                        <th className="text-left text-xs font-medium text-muted-foreground px-4 py-3 hidden sm:table-cell">
                          Category
                        </th>
                        <th className="text-left text-xs font-medium text-muted-foreground px-4 py-3">
                          Status
                        </th>
                        <th className="text-left text-xs font-medium text-muted-foreground px-4 py-3 hidden md:table-cell">
                          Created
                        </th>
                        <th className="text-right text-xs font-medium text-muted-foreground px-4 py-3">
                          Action
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {tickets.map((ticket) => (
                        <tr
                          key={ticket.id}
                          className={cn(
                            "border-b border-border last:border-0 transition-colors hover:bg-muted/30",
                          )}
                        >
                          <td className="px-4 py-3 text-sm font-medium text-foreground">
                            #{ticket.id.slice(0, 8)}
                          </td>
                          <td className="px-4 py-3 text-sm text-foreground max-w-[200px] truncate">
                            {ticket.subject}
                          </td>
                          <td className="px-4 py-3 text-sm text-muted-foreground hidden sm:table-cell capitalize">
                            {ticket.category.replace(/_/g, " ")}
                          </td>
                          <td className="px-4 py-3">
                            <TicketStatusBadge status={ticket.status} />
                          </td>
                          <td className="px-4 py-3 text-sm text-muted-foreground hidden md:table-cell">
                            {formatShortDate(ticket.created_at)}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleViewTicket(ticket)}
                            >
                              View
                              <ChevronRight className="h-3 w-3 ml-1" />
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        <Dialog
          open={dialogOpen}
          onClose={() => {
            setDialogOpen(false)
            setSelectedTicket(null)
            setTicketMessages([])
          }}
          title={selectedTicket?.subject ?? "Ticket Details"}
          className="max-w-xl"
        >
          {selectedTicket && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <TicketStatusBadge status={selectedTicket.status} />
                <span className="text-xs text-muted-foreground">
                  #{selectedTicket.id.slice(0, 8)}
                </span>
                <span className="text-xs text-muted-foreground">
                  {formatDate(selectedTicket.created_at)}
                </span>
              </div>

              <div className="text-xs text-muted-foreground capitalize">
                Category: {selectedTicket.category.replace(/_/g, " ")}
              </div>

              <Separator />

              <div>
                <h4 className="text-sm font-medium text-foreground mb-1">
                  Description
                </h4>
                <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                  {selectedTicket.description}
                </p>
              </div>

              {selectedTicket.attachment_url && (
                <div className="flex items-center gap-2 rounded-lg border border-border p-3">
                  <Paperclip className="h-4 w-4 text-muted-foreground" />
                  <a
                    href={selectedTicket.attachment_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-primary hover:underline truncate"
                  >
                    View Attachment
                  </a>
                </div>
              )}

              <Separator />

              <div>
                <h4 className="text-sm font-medium text-foreground mb-3">
                  Message Thread
                </h4>
                {messagesLoading ? (
                  <div className="space-y-3">
                    {Array.from({ length: 2 }).map((_, i) => (
                      <div
                        key={i}
                        className="h-16 rounded-lg bg-muted animate-pulse"
                      />
                    ))}
                  </div>
                ) : ticketMessages.length === 0 ? (
                  <p className="text-sm text-muted-foreground py-6 text-center">
                    No messages yet. Our team will respond to your ticket soon.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {ticketMessages.map((msg) => (
                      <div
                        key={msg.id}
                        className={cn(
                          "rounded-lg p-3",
                          msg.is_staff
                            ? "bg-primary/5 border border-primary/10"
                            : "bg-muted/50 border border-border",
                        )}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs font-medium text-foreground">
                            {msg.is_staff ? "Support Team" : "You"}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {formatDate(msg.created_at)}
                          </span>
                        </div>
                        <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                          {msg.message}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </Dialog>
      </div>
    </PageTransition>
  )
}
