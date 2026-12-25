// src/components/layout/PublicLayout.tsx
// Sticky responsive public shell with WebView banner, AgeGateConsentModal & footer — Tailwind CSS v4.

import { useEffect, useState } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { ArrowRight, LogIn, Menu, MessageCircle, Sparkles } from 'lucide-react'
import { clearClientSessionArtifacts, useAuthStore } from '@/store/authStore'
import { supabase } from '@/lib/supabase'
import { AgeGateConsentModal } from '@/components/auth/AgeGateConsentModal'
import { InAppBrowserBanner } from '@/components/layout/InAppBrowserBanner'
import { Button, Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui'
import { cn } from '@/lib/utils'
import { COMPLIANCE_DISCLAIMER_TEXT } from '@/utils/complianceDisclaimer'

const PRIMARY_NAV = [
  { to: '/', label: 'Alat Gratis' },
  { to: '/paket', label: 'Paket' },
  { to: '/faq', label: 'FAQ' },
  { to: '/contact', label: 'Kontak' },
] as const

const FOOTER_EXPLORE = [
  { to: '/', label: 'Cek Skrip & Bahan Gratis' },
  { to: '/paket', label: 'Paket Skincluv Comply & Brand' },
  { to: '/faq', label: 'Tanya Jawab (FAQ)' },
] as const

const FOOTER_LEGAL = [
  { to: '/contact', label: 'Hubungi CS Skincluv' },
  { to: '/medical-disclaimer', label: 'Penyangkalan Regulasi & Non-Medis' },
  { to: '/refund-policy', label: 'Kebijakan Pengembalian Dana' },
  { to: '/terms', label: 'Syarat & Ketentuan' },
  { to: '/privacy', label: 'Kebijakan Privasi & Data' },
] as const

export default function PublicLayout() {
  const { user, profile, reset } = useAuthStore()
  const location = useLocation()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  useEffect(() => {
    setMobileMenuOpen(false)
  }, [location.pathname])

  const closeMenu = () => setMobileMenuOpen(false)

  const handleAgeGateSignOut = async () => {
    try {
      await supabase.auth.signOut()
    } catch {
      // Proceed with local session reset even if signOut call fails offline
    } finally {
      reset()
      await clearClientSessionArtifacts()
    }
  }

  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <InAppBrowserBanner />
      <header className="sticky top-0 z-40 border-b border-border/80 bg-background/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link
            to="/"
            aria-label="Skincluv Beranda"
            onClick={closeMenu}
            className="inline-flex shrink-0 items-center gap-2.5 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs">
              <Sparkles className="h-[18px] w-[18px]" aria-hidden="true" />
            </span>
            <span className="font-display text-lg font-extrabold tracking-tight text-foreground">
              Skin<span className="text-primary">cluv</span>
            </span>
          </Link>

          <nav className="hidden items-center gap-1 md:flex" aria-label="Navigasi Utama">
            {PRIMARY_NAV.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  'rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  location.pathname === item.to
                    ? 'bg-brand-soft text-brand-foreground'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                )}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            {user ? (
              <Button variant="primary" size="sm" to="/chatbot" iconLeft={<MessageCircle className="h-4 w-4" aria-hidden="true" />}>
                Skinsistant AI
              </Button>
            ) : (
              <>
                <Button variant="ghost" size="sm" to="/login">Masuk</Button>
                <Button
                  variant="primary"
                  size="sm"
                  to="/register"
                  iconRight={<ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />}
                  className="hidden sm:inline-flex"
                >
                  Daftar
                </Button>
              </>
            )}
            <button
              type="button"
              className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl text-foreground transition-colors duration-150 hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:hidden"
              aria-label="Buka menu navigasi"
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen(true)}
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
        <SheetContent side="right" className="flex w-[min(86vw,320px)] flex-col p-5">
          <SheetHeader className="border-b border-border pb-4 text-left">
            <SheetTitle className="flex items-center gap-2 font-display text-base font-extrabold text-foreground">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-soft text-primary">
                <Sparkles className="h-4 w-4" aria-hidden="true" />
              </span>
              <span>Skincluv Sintesis</span>
            </SheetTitle>
            <SheetDescription className="text-xs text-muted-foreground">
              Navigasi utama halaman publik Skincluv.
            </SheetDescription>
          </SheetHeader>
          <nav className="mt-4 flex flex-1 flex-col gap-1" aria-label="Navigasi Mobile">
            {[...PRIMARY_NAV, { to: '/medical-disclaimer', label: 'Penyangkalan Regulasi' }].map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={closeMenu}
                className={cn(
                  'rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  location.pathname === item.to ? 'bg-brand-soft text-brand-foreground' : 'text-foreground hover:bg-muted'
                )}
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="mt-4 flex items-center gap-2 border-t border-border pt-4">
            {user ? (
              <Button variant="primary" size="md" block to="/chatbot" onClick={closeMenu} iconLeft={<MessageCircle className="h-4 w-4" aria-hidden="true" />}>
                Buka Skinsistant
              </Button>
            ) : (
              <>
                <Button variant="outline" size="md" className="flex-1" to="/login" onClick={closeMenu} iconLeft={<LogIn className="h-4 w-4" aria-hidden="true" />}>
                  Masuk
                </Button>
                <Button variant="primary" size="md" className="flex-1" to="/register" onClick={closeMenu} iconRight={<ArrowRight className="h-4 w-4" aria-hidden="true" />}>
                  Daftar
                </Button>
              </>
            )}
          </div>
        </SheetContent>
      </Sheet>

      <main className="flex-1"><Outlet /></main>

      <footer className="border-t border-border bg-card">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 lg:py-12">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
            <div className="space-y-3 md:col-span-5">
              <Link to="/" className="inline-flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="font-display text-base font-extrabold tracking-tight text-foreground">
                  Skin<span className="text-primary">cluv</span>
                </span>
              </Link>
              <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
                Alat bantu pre-check kepatuhan naskah promosi kosmetik (Anti-AHR &amp; PerBPOM) dan
                pemeriksaan bentrok bahan INCI untuk kreator, seller, dan UMKM lokal Indonesia.
              </p>
              <p className="text-xs font-semibold italic text-brand-foreground">
                &ldquo;Cek dulu sebelum tayang, jualan lebih tenang.&rdquo;
              </p>
            </div>
            <div className="space-y-3 md:col-span-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">Jelajahi</h4>
              <ul className="space-y-2 text-sm">
                {FOOTER_EXPLORE.map((link) => (
                  <li key={link.to}>
                    <Link to={link.to} className="text-muted-foreground transition-colors duration-150 hover:text-primary">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div className="space-y-3 md:col-span-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">Bantuan &amp; Transparansi</h4>
              <ul className="space-y-2 text-sm">
                {FOOTER_LEGAL.map((link) => (
                  <li key={link.to}>
                    <Link to={link.to} className="text-muted-foreground transition-colors duration-150 hover:text-primary">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div className="mt-8 flex flex-col gap-3 border-t border-border pt-6 md:flex-row md:items-start md:justify-between">
            <p className="shrink-0 text-xs text-muted-foreground">
              &copy; {new Date().getFullYear()} Skincluv. Dibuat untuk ekosistem beauty UMKM Indonesia.
            </p>
            <p className="max-w-2xl text-[11px] leading-relaxed text-muted-foreground md:text-right">
              <strong className="text-foreground">Penyangkalan Layanan:</strong> {COMPLIANCE_DISCLAIMER_TEXT}
            </p>
          </div>
        </div>
      </footer>

      <AgeGateConsentModal
        open={Boolean(user && profile && !profile.age_verified_at)}
        onSignOut={() => void handleAgeGateSignOut()}
      />
    </div>
  )
}
