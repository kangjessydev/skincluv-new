// src/components/profile/ProfileAccountEditSheet.tsx
// BottomSheet edit nama lengkap & username akun Skincluv.

import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Save } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import type { Profile } from '@/types/database'
import { Alert, BottomSheet, Button, Field, Input } from '@/components/ui'

interface ProfileAccountEditSheetProps {
  isOpen: boolean
  userId: string | null | undefined
  initialFullName: string | null | undefined
  initialUsername: string | null | undefined
  onClose: () => void
  onProfileUpdated: (updated: Profile) => void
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
          'id, username, full_name, avatar_url, age_verified_at, created_at, updated_at'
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

      if (!isMountedRef.current) return
      onProfileUpdated(data as Profile)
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
      subtitle="Perbarui nama tampilan dan username akun Skincluv Anda"
      expandable={false}
    >
      <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-4">
        <Field id="profile-edit-fullname" label="Nama Lengkap" required>
          <Input
            id="profile-edit-fullname"
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Contoh: Nadira Putri"
            maxLength={80}
            autoComplete="name"
            required
          />
        </Field>

        <Field
          id="profile-edit-username"
          label="Username"
          hint="3–30 karakter huruf kecil, angka, titik, atau garis bawah."
          required
        >
          <Input
            id="profile-edit-username"
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_.]/g, ''))}
            placeholder="contoh: nadiraputri"
            maxLength={30}
            autoComplete="username"
            required
          />
        </Field>

        {errorMsg && (
          <Alert variant="danger" compact>
            {errorMsg}
          </Alert>
        )}

        <div className="flex gap-2 pt-2">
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
            iconLeft={<Save className="h-4 w-4" aria-hidden="true" />}
          >
            {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
          </Button>
        </div>
      </form>
    </BottomSheet>
  )
}
