import { StrictMode } from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { LazyMotion, MotionConfig } from 'motion/react'
import ErrorBoundary from '@/components/ui/ErrorBoundary'
import { domAnimation } from '@/lib/motionFeatures'
import { isAdminOnlySurface } from '@/utils/appSurface'
import App from './App'
import './index.css'

if (typeof window !== 'undefined' && isAdminOnlySurface()) {
  document.title = 'Skincluv Admin Console'
  if ('serviceWorker' in navigator) {
    void navigator.serviceWorker
      .getRegistrations()
      .then((regs) => regs.forEach((r) => void r.unregister()))
      .catch(() => {})
  }
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <LazyMotion features={domAnimation} strict>
          <BrowserRouter>
            <App />
          </BrowserRouter>
        </LazyMotion>
      </MotionConfig>
    </ErrorBoundary>
  </StrictMode>
)
