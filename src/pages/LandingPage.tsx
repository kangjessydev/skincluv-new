// src/pages/LandingPage.tsx
// Public Landing Page Skincluv — Orkestrator tipis modular (<= 300 baris).

import { useState } from 'react'
import '@/styles/landing.css'
import { useScrollReveal } from '@/hooks/useScrollReveal'
import { useAuthStore } from '@/store/authStore'
import { LandingHeroSection } from '@/components/landing/LandingHeroSection'
import { LandingStoryChapters } from '@/components/landing/LandingStoryChapters'
import { LandingTrustAndFaqSection } from '@/components/landing/LandingTrustAndFaqSection'

export default function LandingPage() {
  const { user } = useAuthStore()
  const [openFaq, setOpenFaq] = useState<number | null>(0)

  useScrollReveal()

  const handleToggleFaq = (idx: number) => {
    setOpenFaq((prev) => (prev === idx ? null : idx))
  }

  return (
    <div className="landing-root landing-variant-e">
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
