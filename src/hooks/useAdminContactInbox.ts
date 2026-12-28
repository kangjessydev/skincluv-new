// src/hooks/useAdminContactInbox.ts
// Data loader & mutation hook for Admin CS Inbox (`contact_messages`).

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { sanitizeAdminError } from '@/utils/adminPermissions'
import { dispatchCsInboxUpdated } from '@/hooks/useAdminOpenCsCount'
import {
  computeInboxStats,
  filterContactMessages,
  normalizeContactStatus,
  type ContactMessageRow,
  type ContactStatus,
} from '@/components/admin/inbox/contactInboxTypes'

export interface InboxFeedback {
  type: 'success' | 'error'
  message: string
}

export function useAdminContactInbox() {
  const [messages, setMessages] = useState<ContactMessageRow[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<InboxFeedback | null>(null)
  const [statusFilter, setStatusFilter] = useState('all')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedMessage, setSelectedMessage] = useState<ContactMessageRow | null>(null)
  const reqSeqRef = useRef(0)

  const reload = useCallback(async () => {
    const seq = ++reqSeqRef.current
    setIsLoading(true)
    setErrorMessage(null)
    try {
      const { data, error } = await supabase
        .from('contact_messages')
        .select('id, user_id, name, email, category, message, status, admin_notes, created_at, updated_at')
        .order('created_at', { ascending: false })
        .limit(200)

      if (seq !== reqSeqRef.current) return
      if (error) throw error

      const normalized: ContactMessageRow[] = (data ?? []).map((row) => ({
        ...row,
        status: normalizeContactStatus(row.status),
      }))
      setMessages(normalized)
    } catch (err) {
      if (seq !== reqSeqRef.current) return
      setErrorMessage(sanitizeAdminError(err, 'Gagal memuat kotak masuk pesan pelanggan.'))
    } finally {
      if (seq === reqSeqRef.current) setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    void reload()
  }, [reload])

  const updateMessage = useCallback(
    async (id: string, nextStatus: ContactStatus, adminNotes: string): Promise<boolean> => {
      setIsSaving(true)
      setFeedback(null)
      const nowIso = new Date().toISOString()
      const cleanNotes = adminNotes.trim() || null
      try {
        const { error } = await supabase
          .from('contact_messages')
          .update({
            status: nextStatus,
            admin_notes: cleanNotes,
            updated_at: nowIso,
          })
          .eq('id', id)

        if (error) throw error

        setMessages((prev) =>
          prev.map((row) =>
            row.id === id
              ? { ...row, status: nextStatus, admin_notes: cleanNotes, updated_at: nowIso }
              : row
          )
        )
        setSelectedMessage((prev) =>
          prev && prev.id === id
            ? { ...prev, status: nextStatus, admin_notes: cleanNotes, updated_at: nowIso }
            : prev
        )
        setFeedback({ type: 'success', message: 'Status pesan dan catatan CS berhasil disimpan.' })
        dispatchCsInboxUpdated()
        return true
      } catch (err) {
        setFeedback({
          type: 'error',
          message: sanitizeAdminError(err, 'Gagal memperbarui status pesan pelanggan.'),
        })
        return false
      } finally {
        setIsSaving(false)
      }
    },
    []
  )

  const stats = useMemo(() => computeInboxStats(messages), [messages])
  const filteredMessages = useMemo(
    () =>
      filterContactMessages(messages, {
        status: statusFilter,
        category: categoryFilter,
        query: searchQuery,
      }),
    [messages, statusFilter, categoryFilter, searchQuery]
  )

  return {
    messages,
    filteredMessages,
    stats,
    isLoading,
    isSaving,
    errorMessage,
    feedback,
    setFeedback,
    statusFilter,
    setStatusFilter,
    categoryFilter,
    setCategoryFilter,
    searchQuery,
    setSearchQuery,
    selectedMessage,
    setSelectedMessage,
    updateMessage,
    reload,
  }
}
