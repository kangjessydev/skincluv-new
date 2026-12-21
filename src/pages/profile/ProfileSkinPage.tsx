// src/pages/profile/ProfileSkinPage.tsx
// Sub-page Profil & Preferensi Kulit dengan filter is_active=true, race-guard 23505 & no-wipe dirty guard.

import { useState, useEffect, useCallback, useRef } from 'react'
import { useAuthStore } from '@/store/authStore'
import { supabase } from '@/lib/supabase'
import type { SkinProfile } from '@/types/database'
import {
  isValidSkinType,
  normalizeSkinType,
  splitSkinConcerns,
  type CanonicalSkinType,
} from '@/utils/skinProfileOptions'
import { PageHeader } from '@/components/ui'
import { SkinPassportPreview } from '@/components/profile/SkinPassportPreview'
import { SkinPreferenceForm } from '@/components/profile/SkinPreferenceForm'

const SKIN_PROFILE_SELECT =
  'id, user_id, scan_image_url, skin_type, skin_concerns, analysis_notes, is_active, created_at'

export default function ProfileSkinPage() {
  const user = useAuthStore((s) => s.user)
  const activeSkinProfile = useAuthStore((s) => s.activeSkinProfile)
  const setActiveSkinProfile = useAuthStore((s) => s.setActiveSkinProfile)

  const [skinType, setSkinType] = useState<CanonicalSkinType>('normal')
  const [regularConcerns, setRegularConcerns] = useState<string[]>([])
  const [customConcerns, setCustomConcerns] = useState<string[]>([])
  const [sensitivities, setSensitivities] = useState<string[]>([])

  const [fetching, setFetching] = useState(true)
  const [fetchError, setFetchError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [isSuccess, setIsSuccess] = useState(false)
  const [isNoticeDismissed, setIsNoticeDismissed] = useState(false)

  const isMountedRef = useRef(true)
  const reqSeqRef = useRef(0)
  const hydratedUserIdRef = useRef<string | null>(null)
  const isDirtyRef = useRef(false)
  const messageTimerRef = useRef<number | null>(null)

  useEffect(() => {
    isMountedRef.current = true
    return () => {
      isMountedRef.current = false
      reqSeqRef.current += 1
      if (messageTimerRef.current !== null) {
        window.clearTimeout(messageTimerRef.current)
      }
    }
  }, [])

  const applySkinProfileToForm = useCallback(
    (profile: { skin_type?: string | null; skin_concerns?: string[] | null }) => {
      setSkinType(normalizeSkinType(profile.skin_type))
      const split = splitSkinConcerns(profile.skin_concerns)
      setRegularConcerns(split.regularConcerns)
      setCustomConcerns(split.customConcerns)
      setSensitivities(split.sensitivities)
    },
    []
  )

  const fetchFromDatabase = useCallback(
    async (userId: string) => {
      const reqId = ++reqSeqRef.current
      setFetching(true)
      setFetchError(null)

      try {
        const { data, error } = await supabase
          .from('skin_profiles')
          .select(SKIN_PROFILE_SELECT)
          .eq('user_id', userId)
          .eq('is_active', true)
          .maybeSingle()

        if (error) throw error
        if (!isMountedRef.current || reqSeqRef.current !== reqId) return

        hydratedUserIdRef.current = userId
        isDirtyRef.current = false
        if (data) {
          const normalized = {
            ...(data as Omit<SkinProfile, 'raw_ai_response'>),
            raw_ai_response: null,
          }
          setActiveSkinProfile(normalized)
          applySkinProfileToForm(normalized)
        }
      } catch (err) {
        console.error('[ProfileSkinPage] Error fetching active skin profile:', err)
        if (!isMountedRef.current || reqSeqRef.current !== reqId) return
        setFetchError('Gagal memuat profil kulit Anda. Coba muat ulang sebelum menyimpan.')
      } finally {
        if (isMountedRef.current && reqSeqRef.current === reqId) {
          setFetching(false)
        }
      }
    },
    [applySkinProfileToForm, setActiveSkinProfile]
  )

  useEffect(() => {
    const userId = user?.id
    if (!userId) {
      hydratedUserIdRef.current = null
      isDirtyRef.current = false
      setFetchError(null)
      setFetching(false)
      return
    }

    if (hydratedUserIdRef.current === userId) {
      if (!isDirtyRef.current && activeSkinProfile && activeSkinProfile.user_id === userId) {
        applySkinProfileToForm(activeSkinProfile)
      }
      return
    }

    if (activeSkinProfile && activeSkinProfile.user_id === userId) {
      hydratedUserIdRef.current = userId
      isDirtyRef.current = false
      applySkinProfileToForm(activeSkinProfile)
      setFetchError(null)
      setFetching(false)
      return
    }

    void fetchFromDatabase(userId)
  }, [user?.id, activeSkinProfile, applySkinProfileToForm, fetchFromDatabase])

  const showTempMessage = (success: boolean, text: string) => {
    setIsSuccess(success)
    setMessage(text)
    if (messageTimerRef.current !== null) {
      window.clearTimeout(messageTimerRef.current)
    }
    if (success) {
      messageTimerRef.current = window.setTimeout(() => {
        if (isMountedRef.current) setMessage(null)
      }, 5000)
    }
  }

  const handleSave = async () => {
    if (!user || fetchError || saving) return
    if (!isValidSkinType(skinType)) {
      showTempMessage(false, 'Tipe kulit yang dipilih tidak valid.')
      return
    }

    setSaving(true)
    setMessage(null)
    const combinedConcerns = [...regularConcerns, ...customConcerns, ...sensitivities]

    try {
      const { data: existing, error: existingErr } = await supabase
        .from('skin_profiles')
        .select('id')
        .eq('user_id', user.id)
        .eq('is_active', true)
        .maybeSingle()

      if (existingErr) throw existingErr

      let result = existing
        ? await supabase
            .from('skin_profiles')
            .update({ skin_type: skinType, skin_concerns: combinedConcerns })
            .eq('id', existing.id)
            .select(SKIN_PROFILE_SELECT)
            .single()
        : await supabase
            .from('skin_profiles')
            .insert({
              user_id: user.id,
              skin_type: skinType,
              skin_concerns: combinedConcerns,
              is_active: true,
            })
            .select(SKIN_PROFILE_SELECT)
            .single()

      if (result.error?.code === '23505') {
        const { data: concurrentActive, error: concurrentErr } = await supabase
          .from('skin_profiles')
          .select('id')
          .eq('user_id', user.id)
          .eq('is_active', true)
          .maybeSingle()
        if (concurrentErr) throw concurrentErr
        if (!concurrentActive) throw result.error

        result = await supabase
          .from('skin_profiles')
          .update({ skin_type: skinType, skin_concerns: combinedConcerns })
          .eq('id', concurrentActive.id)
          .select(SKIN_PROFILE_SELECT)
          .single()
      }

      if (result.error) throw result.error
      if (!isMountedRef.current) return

      if (result.data) {
        const saved = {
          ...(result.data as Omit<SkinProfile, 'raw_ai_response'>),
          raw_ai_response: null,
        }
        isDirtyRef.current = false
        setActiveSkinProfile(saved)
      }

      try {
        await supabase.rpc('track_profile_completion')
      } catch {
        // Non-blocking mission tracker
      }

      if (isMountedRef.current) {
        showTempMessage(
          true,
          'Profil kulit berhasil diperbarui! Rekomendasi Skinsistant AI akan otomatis menyesuaikan.'
        )
      }
    } catch (err: unknown) {
      console.error('[ProfileSkinPage] Error saving skin profile:', err)
      if (isMountedRef.current) {
        showTempMessage(false, 'Gagal menyimpan profil kulit. Silakan coba lagi.')
      }
    } finally {
      if (isMountedRef.current) setSaving(false)
    }
  }

  return (
    <div className="mx-auto w-full max-w-5xl space-y-4 px-4 pt-4 pb-8 animate-in fade-in-0 duration-200 lg:space-y-6 lg:px-8 lg:py-8">
      <PageHeader
        hideTitleOnMobile
        title="Profil & Preferensi Kulit"
        subtitle="Konfigurasikan tipe kulit dan bahan yang ingin kamu hindari untuk mempersonalisasi rekomendasi Skinsistant AI."
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(260px,320px)_minmax(0,1fr)] lg:items-start">
        <SkinPassportPreview
          skinType={skinType}
          concerns={[...regularConcerns, ...customConcerns]}
          sensitivities={sensitivities}
        />

        <SkinPreferenceForm
          skinType={skinType}
          regularConcerns={regularConcerns}
          customConcerns={customConcerns}
          sensitivities={sensitivities}
          fetching={fetching}
          fetchError={fetchError}
          saving={saving}
          message={message}
          isSuccess={isSuccess}
          isNoticeDismissed={isNoticeDismissed}
          onDismissNotice={() => setIsNoticeDismissed(true)}
          onSelectSkinType={(val) => {
            isDirtyRef.current = true
            setSkinType(val)
          }}
          onToggleConcern={(item) => {
            isDirtyRef.current = true
            setRegularConcerns((prev) =>
              prev.includes(item) ? prev.filter((c) => c !== item) : [...prev, item]
            )
          }}
          onRemoveCustomConcern={(item) => {
            isDirtyRef.current = true
            setCustomConcerns((prev) => prev.filter((c) => c !== item))
          }}
          onToggleSensitivity={(item) => {
            isDirtyRef.current = true
            setSensitivities((prev) =>
              prev.includes(item) ? prev.filter((s) => s !== item) : [...prev, item]
            )
          }}
          onRetryFetch={() => {
            if (user?.id) void fetchFromDatabase(user.id)
          }}
          onSave={() => void handleSave()}
        />
      </div>
    </div>
  )
}
