// src/components/auth/AgeGateConsentModal.tsx
// Blocking 18+ consent gate for OAuth / existing sessions missing profiles.age_verified_at (Invariant 24).

import { useState } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { ShieldCheck } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/authStore'
import { recordServerAgeVerification } from '@/utils/ageGate'
import { AgeGateCheckbox } from '@/components/auth/AgeGateCheckbox'
import { Alert, Button } from '@/components/ui'

interface AgeGateConsentModalProps {
  open: boolean
  onSignOut: () => void
}

export function AgeGateConsentModal({ open, onSignOut }: AgeGateConsentModalProps) {
  const { profile, setProfile } = useAuthStore()
  const [confirmed, setConfirmed] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleConfirm = async () => {
    if (!confirmed || submitting) return
    setSubmitting(true)
    setError(null)
    const { verifiedAt, error: rpcErr } = await recordServerAgeVerification(supabase)
    if (rpcErr || !verifiedAt) {
      setError('Gagal menyimpan konfirmasi usia ke server. Silakan coba kembali.')
      setSubmitting(false)
      return
    }
    if (profile) {
      setProfile({ ...profile, age_verified_at: verifiedAt })
    }
    setSubmitting(false)
  }

  return (
    <Dialog.Root open={open}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/50 p-4 backdrop-blur-[2px]">
          <Dialog.Content
            onEscapeKeyDown={(e) => e.preventDefault()}
            onPointerDownOutside={(e) => e.preventDefault()}
            onInteractOutside={(e) => e.preventDefault()}
            className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-xl outline-none"
          >
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-brand-soft text-primary">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <Dialog.Title className="font-display text-lg font-extrabold tracking-tight text-foreground">
              Konfirmasi Usia Minimal 18 Tahun
            </Dialog.Title>
            <Dialog.Description className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
              Sesuai kepatuhan pelindungan data (UU PDP No. 27/2022 &amp; PP No. 33/2026), kami
              perlu mencatat konfirmasi usia Anda sebelum melanjutkan penggunaan layanan.
            </Dialog.Description>

            <div className="mt-4 space-y-4">
              {error && (
                <Alert variant="danger" compact>
                  {error}
                </Alert>
              )}
              <AgeGateCheckbox
                id="modal-age-gate-18"
                checked={confirmed}
                onChange={setConfirmed}
                disabled={submitting}
              />
              <div className="flex flex-col gap-2 sm:flex-row-reverse">
                <Button
                  variant="primary"
                  size="md"
                  block
                  disabled={!confirmed}
                  loading={submitting}
                  onClick={() => void handleConfirm()}
                >
                  Simpan &amp; Lanjutkan
                </Button>
                <Button variant="ghost" size="md" disabled={submitting} onClick={onSignOut}>
                  Keluar
                </Button>
              </div>
            </div>
          </Dialog.Content>
        </Dialog.Overlay>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
