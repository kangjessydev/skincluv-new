// src/pages/LandingPage.tsx
// Public Landing Page Skincluv — Pure Tailwind CSS v4 orkestrator tipis modular (<= 300 baris).

import { useState } from 'react'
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
      <LandingStoryChapters />
      <LandingTrustAndFaqSection
        isLoggedIn={Boolean(user)}
        openFaq={openFaq}
        onToggleFaq={handleToggleFaq}
      />
    </div>
  )
}
