// src/pages/LandingPage.tsx
// Public PLG Landing Page Skincluv Sintesis — 2-Tab Free Compliance Workbench at `/` (T1.3/T1.5).

import { useState } from 'react'
import { PublicComplianceWorkbench } from '@/components/compliance/PublicComplianceWorkbench'
import { LandingHeroSection } from '@/components/landing/LandingHeroSection'
import { LandingStoryChapters } from '@/components/landing/LandingStoryChapters'
import { LandingTrustAndFaqSection } from '@/components/landing/LandingTrustAndFaqSection'
import { useAuthStore } from '@/store/authStore'

export default function LandingPage() {
  const { user } = useAuthStore()
  const [openFaq, setOpenFaq] = useState<number | null>(0)

  const handleToggleFaq = (idx: number) => {
    setOpenFaq((prev) => (prev === idx ? null : idx))
  }

  return (
    <div className="bg-background text-foreground">
      <LandingHeroSection isLoggedIn={Boolean(user)} />
      <PublicComplianceWorkbench />
      <LandingStoryChapters />
      <LandingTrustAndFaqSection
        isLoggedIn={Boolean(user)}
        openFaq={openFaq}
        onToggleFaq={handleToggleFaq}
      />
    </div>
  )
}
