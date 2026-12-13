// src/components/profile/ProfileAccountEditSheet.tsx
// BottomSheet edit nama lengkap & username agar misi complete_profile (Migration 093) dapat dipenuhi.

import { useState, useEffect, useRef, type FormEvent } from 'react'
import { Save } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import type { Profile } from '@/types/database'
import { Alert, BottomSheet, Button } from '@/components/ui'

interface ProfileAccountEditSheetProps {
  isOpen: boolean
  userId: string | null | undefined
  initialFullName: string | null | undefined
  initialUsername: string | null | undefined
  onClose: () => void
  onProfileUpdated: (updated: Profile, missionCompleted: boolean) => void
}

const USERNAME_REGEX = /^[a-z0-9_.]{3,30}$/

export function ProfileAccountEditSheet({
  isOpen,
  userId,
  initialFullName,
  initialUsername,
  onClose,
  onProfileUpdated,
}: ProfileAccountEditSheetProps) {
  const [fullName, setFullName] = useState('')
  const [username, setUsername] = useState('')
  const [saving, setSaving] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const isMountedRef = useRef(true)

  useEffect(() => {
    isMountedRef.current = true
    return () => {
      isMountedRef.current = false
    }
  }, [])

  useEffect(() => {
    if (isOpen) {
      setFullName(initialFullName || '')
      setUsername(initialUsername || '')
      setErrorMsg(null)
    }
  }, [isOpen, initialFullName, initialUsername])

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!userId || saving) return

    const cleanName = fullName.trim()
    const cleanUsername = username.trim().toLowerCase()

    if (cleanName.length < 2 || cleanName.length > 80) {
      setErrorMsg('Nama lengkap harus terdiri dari 2 hingga 80 karakter.')
      return
    }

    if (!USERNAME_REGEX.test(cleanUsername)) {
      setErrorMsg('Username harus 3–30 karakter (huruf kecil, angka, garis bawah, atau titik).')
      return
    }

    setSaving(true)
    setErrorMsg(null)

    try {
      const { data, error } = await supabase
        .from('profiles')
        .update({ full_name: cleanName, username: cleanUsername })
        .eq('id', userId)
        .select(
          'id, username, full_name, avatar_url, chatbot_memory_consent, chatbot_scan_master_consent, chatbot_face_scan_consent, chatbot_product_scan_consent, chatbot_consent_updated_at, created_at, updated_at'
        )
        .single()

      if (error) {
        if (!isMountedRef.current) return
        if (error.code === '23505') {
          setErrorMsg('Username sudah dipakai pengguna lain. Silakan pilih username berbeda.')
        } else {
          setErrorMsg('Gagal menyimpan identitas akun. Silakan coba lagi.')
        }
        return
      }

      let missionCompleted = false
      try {
        const { data: rpcData } = await supabase.rpc('track_profile_completion')
        if (typeof rpcData === 'object' && rpcData !== null && !Array.isArray(rpcData)) {
          missionCompleted = rpcData.profile_completed === true
        }
      } catch {
        // Pelacakan misi bersifat non-blocking
      }

      if (!isMountedRef.current) return
      onProfileUpdated(data as Profile, missionCompleted)
      onClose()
    } catch (err) {
      console.error('[ProfileAccountEditSheet] Save failed:', err)
      if (isMountedRef.current) {
        setErrorMsg('Terjadi gangguan saat menyimpan profil. Silakan coba lagi.')
      }
    } finally {
      if (isMountedRef.current) setSaving(false)
    }
  }

  return (
    <BottomSheet
      isOpen={isOpen}
      onClose={onClose}
      title="Edit Identitas Akun"
      subtitle="Lengkapi nama &amp; username untuk profil akun serta misi Profil Lengkap"
      expandable={false}
    >
      <form onSubmit={(e) => void handleSubmit(e)} className="cluv-flex-col cluv-gap-4">
        <div className="cluv-field">
          <label htmlFor="profile-edit-fullname" className="cluv-label">
            Nama Lengkap
          </label>
          <input
            id="profile-edit-fullname"
            type="text"
            className="cluv-input"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Contoh: Nadira Putri"
            maxLength={80}
            autoComplete="name"
            required
          />
        </div>

        <div className="cluv-field">
          <label htmlFor="profile-edit-username" className="cluv-label">
            Username
          </label>
          <input
            id="profile-edit-username"
            type="text"
            className="cluv-input"
            value={username}
            onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_.]/g, ''))}
            placeholder="contoh: nadiraputri"
            maxLength={30}
            autoComplete="username"
            required
          />
          <span className="cluv-field-help">
            3–30 karakter huruf kecil, angka, titik, atau garis bawah.
          </span>
        </div>

        {errorMsg && (
          <Alert variant="danger" compact>
            {errorMsg}
          </Alert>
        )}

        <div className="cluv-flex-row cluv-gap-2 cluv-pt-2">
          <Button
            type="button"
            variant="outline"
            size="md"
            block
            onClick={onClose}
            disabled={saving}
          >
            Batal
          </Button>
          <Button
            type="submit"
            variant="primary"
            size="md"
            block
            loading={saving}
            iconLeft={<Save size={15} />}
          >
            {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
          </Button>
        </div>
      </form>
    </BottomSheet>
  )
}
