import { PageTransition } from "@/components/common/PageTransition"
import { LoanApplicationWizard } from "@/components/loan/LoanApplicationWizard"

export default function LoanApplicationPage() {
  return (
    <PageTransition>
      <LoanApplicationWizard />
    </PageTransition>
  )
}
