import { lazy } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { ENABLE_FACE_SCAN, ENABLE_MISSIONS } from '@/config/featureFlags'
import { useAuthStore } from '@/store/authStore'
import ConsumerShell from '@/components/layout/ConsumerShell'
import PublicLayout from '@/components/layout/PublicLayout'
import LandingPage from '@/pages/LandingPage'
import DashboardPage from '@/pages/app/DashboardPage'

const FaceScanPage = lazy(() => import('@/pages/app/FaceScanPage'))
const ScanHistoryPage = lazy(() => import('@/pages/app/ScanHistoryPage'))
const IngredientScanPage = lazy(() => import('@/pages/app/IngredientScanPage'))
const ChatbotPage = lazy(() => import('@/pages/app/ChatbotPage'))
const MissionsPage = lazy(() => import('@/pages/app/MissionsPage'))
const PricingPage = lazy(() => import('@/pages/app/PricingPage'))
const CheckoutPage = lazy(() => import('@/pages/app/CheckoutPage'))
const PaymentSuccessPage = lazy(() => import('@/pages/app/PaymentSuccessPage'))
const ProfilePage = lazy(() => import('@/pages/app/ProfilePage'))
const ProfileSkinPage = lazy(() => import('@/pages/profile/ProfileSkinPage'))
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

      {/* Unified Mobile-First Consumer Shell (ADR 003/004) */}
      <Route element={user ? <ConsumerShell /> : <Navigate to="/login" replace />}>
        <Route path="chatbot" element={<ChatbotPage />} />
        <Route path="chatbot/:sessionId" element={<ChatbotPage />} />
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="beranda-2" element={<Navigate to="/dashboard" replace />} />
        <Route path="app" element={<Navigate to="/chatbot" replace />} />
        <Route path="face-scan" element={ENABLE_FACE_SCAN ? <FaceScanPage /> : <Navigate to="/" replace />} />
        <Route path="scan-history" element={<ScanHistoryPage />} />
        <Route path="ingredient-scan" element={<IngredientScanPage />} />
        <Route path="missions" element={ENABLE_MISSIONS ? <MissionsPage /> : <Navigate to="/dashboard" replace />} />
        <Route path="paket" element={<PricingPage />} />
        <Route path="pricing" element={<Navigate to="/paket" replace />} />
        <Route path="faq" element={<FaqPage />} />
        <Route path="checkout" element={<CheckoutPage />} />
        <Route path="checkout/:reference" element={<CheckoutPage />} />
        <Route path="transactions" element={<Navigate to="/profile/billing?tab=tagihan" replace />} />
        <Route path="coin-history" element={<Navigate to="/profile/billing?tab=credits" replace />} />
        <Route path="payment-success" element={<PaymentSuccessPage />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="profile/skin" element={<ProfileSkinPage />} />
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
