import { lazy } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuthStore } from '@/store/authStore'
import AppLayout from '@/components/layout/AppLayout'
import PublicLayout from '@/components/layout/PublicLayout'
import AdminRoute from '@/components/admin/AdminRoute'
import LandingPage from '@/pages/LandingPage'
import DashboardPage from '@/pages/app/DashboardPage'

const FaceScanPage = lazy(() => import('@/pages/app/FaceScanPage'))
const ScanHistoryPage = lazy(() => import('@/pages/app/ScanHistoryPage'))
const IngredientScanPage = lazy(() => import('@/pages/app/IngredientScanPage'))
const ChatbotPage = lazy(() => import('@/pages/app/ChatbotPage'))
const MissionsPage = lazy(() => import('@/pages/app/MissionsPage'))
const PricingPage = lazy(() => import('@/pages/app/PricingPage'))
const AppPricingPage = lazy(() => import('@/pages/app/AppPricingPage'))
const AppFaqPage = lazy(() => import('@/pages/app/AppFaqPage'))
const CheckoutPage = lazy(() => import('@/pages/app/CheckoutPage'))
const TransactionHistoryPage = lazy(() => import('@/pages/app/TransactionHistoryPage'))
const CoinHistoryPage = lazy(() => import('@/pages/app/CoinHistoryPage'))
const PaymentSuccessPage = lazy(() => import('@/pages/app/PaymentSuccessPage'))
const ProfilePage = lazy(() => import('@/pages/app/ProfilePage'))
const ProfileSkinPage = lazy(() => import('@/pages/profile/ProfileSkinPage'))
const ProfileBillingPage = lazy(() => import('@/pages/profile/ProfileBillingPage'))
const PrivacyCenterPage = lazy(() => import('@/pages/app/PrivacyCenterPage'))
const NotificationsPage = lazy(() => import('@/pages/app/NotificationsPage'))

const TermsPage = lazy(() => import('@/pages/public/TermsPage'))
const PrivacyPolicyPage = lazy(() => import('@/pages/public/PrivacyPolicyPage'))
const MedicalDisclaimerPage = lazy(() => import('@/pages/public/MedicalDisclaimerPage'))
const RefundPolicyPage = lazy(() => import('@/pages/public/RefundPolicyPage'))
const ContactPage = lazy(() => import('@/pages/public/ContactPage'))
const AboutPage = lazy(() => import('@/pages/public/AboutPage'))
const FaqPage = lazy(() => import('@/pages/public/FaqPage'))
const DownloadPage = lazy(() => import('@/pages/public/DownloadPage'))
const NotFoundPage = lazy(() => import('@/pages/public/NotFoundPage'))
const DesignSystemPage = lazy(() => import('@/pages/DesignSystemPage'))

export default function ConsumerSubRouter() {
  const user = useAuthStore((state) => state.user)

  return (
    <Routes>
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
        <Route path="about" element={<AboutPage />} />
        <Route path="download" element={<DownloadPage />} />
        <Route path="unduh" element={<Navigate to="/download" replace />} />
      </Route>

      {/* Cluv Framework Living Design System Documentation Portal */}
      {import.meta.env.DEV ? (
        <>
          <Route path="design-system" element={<DesignSystemPage />} />
          <Route path="docs" element={<Navigate to="/design-system" replace />} />
        </>
      ) : (
        <Route element={<AdminRoute roleGroup="config" unauthorizedRedirectTo="/dashboard" />}>
          <Route path="design-system" element={<DesignSystemPage />} />
          <Route path="docs" element={<Navigate to="/design-system" replace />} />
        </Route>
      )}

      {/* Protected app routes */}
      <Route element={user ? <AppLayout /> : <Navigate to="/login" replace />}>
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="beranda-2" element={<Navigate to="/dashboard" replace />} />
        <Route path="app" element={<Navigate to="/dashboard" replace />} />
        <Route path="face-scan" element={<FaceScanPage />} />
        <Route path="scan-history" element={<ScanHistoryPage />} />
        <Route path="ingredient-scan" element={<IngredientScanPage />} />
        <Route path="chatbot" element={<ChatbotPage />} />
        <Route path="chatbot/:sessionId" element={<ChatbotPage />} />
        <Route path="missions" element={<MissionsPage />} />
        <Route path="paket" element={<AppPricingPage />} />
        <Route path="pricing" element={<Navigate to="/paket" replace />} />
        <Route path="faq" element={<AppFaqPage />} />
        <Route path="checkout" element={<CheckoutPage />} />
        <Route path="checkout/:reference" element={<CheckoutPage />} />
        <Route path="transactions" element={<TransactionHistoryPage />} />
        <Route path="coin-history" element={<CoinHistoryPage />} />
        <Route path="payment-success" element={<PaymentSuccessPage />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="profile/skin" element={<ProfileSkinPage />} />
        <Route path="profile/billing" element={<ProfileBillingPage />} />
        <Route path="privacy-center" element={<PrivacyCenterPage />} />
        <Route path="notifications" element={<NotificationsPage />} />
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
