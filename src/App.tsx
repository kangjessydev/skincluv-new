import { lazy, Suspense } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuthInit } from '@/hooks/useAuthInit'
import { useAuthStore } from '@/store/authStore'
import AuthLayout from '@/components/layout/AuthLayout'
import ScrollToTop from '@/components/layout/ScrollToTop'
import LoadingScreen from '@/components/ui/LoadingScreen'
import PageLoader from '@/components/ui/PageLoader'
import LoginPage from '@/pages/auth/LoginPage'
import { getDefaultAuthenticatedPath, isAdminOnlySurface } from '@/utils/appSurface'

const RegisterPage = lazy(() => import('@/pages/auth/RegisterPage'))
const ForgotPasswordPage = lazy(() => import('@/pages/auth/ForgotPasswordPage'))
const ResetPasswordPage = lazy(() => import('@/pages/auth/ResetPasswordPage'))
const AuthCallbackPage = lazy(() => import('@/pages/auth/AuthCallbackPage'))

// Compile-time surface elimination so `build:app` ships 0 admin chunks and `build:admin` ships 0 consumer chunks
const AdminSubRouter =
  import.meta.env.VITE_APP_SURFACE === 'app'
    ? null
    : lazy(() => import('@/routes/AdminSubRouter'))

const ConsumerSubRouter =
  import.meta.env.VITE_APP_SURFACE === 'admin'
    ? null
    : lazy(() => import('@/routes/ConsumerSubRouter'))

export default function App() {
  useAuthInit()

  const { user, isInitialized } = useAuthStore()

  if (!isInitialized) {
    return <LoadingScreen />
  }

  const isAdminSurface = isAdminOnlySurface()
  const defaultAuthedPath = getDefaultAuthenticatedPath()

  return (
    <>
      <ScrollToTop />
      <Suspense fallback={<PageLoader />}>
        <Routes>
          {/* Shared auth routes */}
          <Route element={<AuthLayout />}>
            <Route
              path="/login"
              element={!user ? <LoginPage /> : <Navigate to={defaultAuthedPath} replace />}
            />
            {!isAdminSurface && (
              <Route
                path="/register"
                element={!user ? <RegisterPage /> : <Navigate to={defaultAuthedPath} replace />}
              />
            )}
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route path="/auth/callback" element={<AuthCallbackPage />} />
          </Route>

          {/* Isolated Admin Portal (`/admin/*`) */}
          {AdminSubRouter && (
            <>
              <Route path="/v2/admin" element={<Navigate to="/admin" replace />} />
              <Route path="/v2/admin/*" element={<Navigate to="/admin" replace />} />
              <Route path="/admin/*" element={<AdminSubRouter />} />
            </>
          )}

          {/* Hostname / compile-time surface switch */}
          {isAdminSurface || !ConsumerSubRouter ? (
            <>
              <Route
                path="/"
                element={<Navigate to={user ? '/admin' : '/login'} replace />}
              />
              <Route
                path="*"
                element={<Navigate to={user ? '/admin' : '/login'} replace />}
              />
            </>
          ) : (
            <Route path="/*" element={<ConsumerSubRouter />} />
          )}
        </Routes>
      </Suspense>
    </>
  )
}
