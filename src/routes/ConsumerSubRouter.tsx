import { lazy } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuthStore } from '@/store/authStore'
import ConsumerShell from '@/components/layout/ConsumerShell'
import PublicLayout from '@/components/layout/PublicLayout'
import LandingPage from '@/pages/LandingPage'
import DashboardPage from '@/pages/app/DashboardPage'

const BrandStorePage = lazy(() => import('@/pages/app/BrandStorePage'))
const PricingPage = lazy(() => import('@/pages/app/PricingPage'))
const CheckoutPage = lazy(() => import('@/pages/app/CheckoutPage'))
const PaymentSuccessPage = lazy(() => import('@/pages/app/PaymentSuccessPage'))
const ProfilePage = lazy(() => import('@/pages/app/ProfilePage'))
const ProfileBillingPage = lazy(() => import('@/pages/profile/ProfileBillingPage'))
const PrivacyCenterPage = lazy(() => import('@/pages/app/PrivacyCenterPage'))

const TermsPage = lazy(() => import('@/pages/public/TermsPage'))
const PrivacyPolicyPage = lazy(() => import('@/pages/public/PrivacyPolicyPage'))
const MedicalDisclaimerPage = lazy(() => import('@/pages/public/MedicalDisclaimerPage'))
const RefundPolicyPage = lazy(() => import('@/pages/public/RefundPolicyPage'))
const ContactPage = lazy(() => import('@/pages/public/ContactPage'))
const FaqPage = lazy(() => import('@/pages/public/FaqPage'))
const NotFoundPage = lazy(() => import('@/pages/public/NotFoundPage'))
const BrandWidgetPage = lazy(() => import('@/pages/public/BrandWidgetPage'))

export default function ConsumerSubRouter() {
  const user = useAuthStore((state) => state.user)

  return (
    <Routes>
      {/* Public lightweight Hosted Widget for brand Bio IG/TikTok/WA CS (ADR 005 Stage 2) */}
      <Route path="w/:brandSlug" element={<BrandWidgetPage />} />

      {/* Decommissioned B2C tool redirects to PLG compliance workbench */}
      <Route path="face-scan" element={<Navigate to="/" replace />} />
      <Route path="ingredient-scan" element={<Navigate to="/" replace />} />
      <Route path="chatbot" element={<Navigate to="/" replace />} />
      <Route path="chatbot/:sessionId" element={<Navigate to="/" replace />} />

      {/* Public regulatory, trust, & informational routes */}
      <Route element={<PublicLayout />}>
        <Route index element={<LandingPage />} />
        {!user && (
          <>
            <Route path="paket" element={<PricingPage />} />
            <Route path="pricing" element={<Navigate to="/paket" replace />} />
            <Route path="faq" element={<FaqPage />} />
          </>
        )}
        <Route path="terms" element={<TermsPage />} />
        <Route path="privacy" element={<PrivacyPolicyPage />} />
        <Route path="refund-policy" element={<RefundPolicyPage />} />
        <Route path="medical-disclaimer" element={<MedicalDisclaimerPage />} />
        <Route path="contact" element={<ContactPage />} />
        <Route path="about" element={<Navigate to="/" replace />} />
        <Route path="download" element={<Navigate to="/" replace />} />
        <Route path="unduh" element={<Navigate to="/" replace />} />
      </Route>

      {/* Authenticated Skincluv App Shell */}
      <Route element={user ? <ConsumerShell /> : <Navigate to="/login" replace />}>
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="dashboard/toko" element={<BrandStorePage />} />
        <Route path="beranda-2" element={<Navigate to="/dashboard" replace />} />
        <Route path="app" element={<Navigate to="/dashboard" replace />} />
        <Route path="missions" element={<Navigate to="/dashboard" replace />} />
        <Route path="scan-history" element={<Navigate to="/dashboard" replace />} />
        <Route path="paket" element={<PricingPage />} />
        <Route path="pricing" element={<Navigate to="/paket" replace />} />
        <Route path="faq" element={<FaqPage />} />
        <Route path="checkout" element={<CheckoutPage />} />
        <Route path="checkout/:reference" element={<CheckoutPage />} />
        <Route path="transactions" element={<Navigate to="/profile/billing?tab=tagihan" replace />} />
        <Route path="coin-history" element={<Navigate to="/profile/billing?tab=tagihan" replace />} />
        <Route path="payment-success" element={<PaymentSuccessPage />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="profile/skin" element={<Navigate to="/profile" replace />} />
        <Route path="profile/billing" element={<ProfileBillingPage />} />
        <Route path="privacy-center" element={<PrivacyCenterPage />} />
        <Route path="notifications" element={<Navigate to="/profile" replace />} />
        <Route path="wallet" element={<Navigate to="/paket" replace />} />
      </Route>

      {/* Fallback 404 Catch-All */}
      <Route element={<PublicLayout />}>
        <Route path="404" element={<NotFoundPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}
