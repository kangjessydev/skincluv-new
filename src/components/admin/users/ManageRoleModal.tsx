import { useEffect, useState } from 'react'
import { Shield } from 'lucide-react'
import { Alert, Button, Modal } from '@/components/ui'
import { cn } from '@/lib/utils'
import { ROLE_OPTIONS, type AdminUserItem } from './types'

interface ManageRoleModalProps {
  user: AdminUserItem | null
  canAssignSuperAdmin: boolean
  isSubmitting: boolean
  onClose: () => void
  onSubmit: (user: AdminUserItem, nextRole: string) => Promise<boolean>
}

export function ManageRoleModal({
  user,
  canAssignSuperAdmin,
  isSubmitting,
  onClose,
  onSubmit,
}: ManageRoleModalProps) {
  const [targetRole, setTargetRole] = useState('customer')

  useEffect(() => {
    if (user) {
      setTargetRole(user.role || 'customer')
    }
  }, [user])

  const currentRole = user?.role || 'customer'
  const visibleOptions = ROLE_OPTIONS.filter(
    (opt) => !opt.requiresSuperAdmin || canAssignSuperAdmin || currentRole === opt.value
  )

  return (
    <Modal
      open={Boolean(user)}
      onClose={() => {
        if (!isSubmitting) onClose()
      }}
      closeOnOutsideClick={!isSubmitting}
      title={
        <span className="inline-flex items-center gap-2">
          <Shield className="h-[18px] w-[18px] text-primary" aria-hidden="true" />
          <span>Kelola Hak Akses Role</span>
        </span>
      }
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose} disabled={isSubmitting}>
            Batal
          </Button>
          <Button
            variant="primary"
            size="sm"
            loading={isSubmitting}
            disabled={!user || targetRole === currentRole}
            onClick={() => user && void onSubmit(user, targetRole)}
          >
            Simpan Hak Akses
          </Button>
        </>
      }
    >
      {user && (
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-3 rounded-xl border border-border bg-muted/50 p-3">
            <div
              aria-hidden="true"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-soft text-xs font-bold text-brand-foreground"
            >
              {user.full_name?.charAt(0).toUpperCase() || 'U'}
            </div>
            <div className="min-w-0">
              <span className="block truncate text-sm font-bold text-foreground">
                {user.full_name || user.username || 'Pelanggan Skincluv'}
              </span>
              <span className="block text-xs text-muted-foreground">
                Role saat ini: <strong className="text-foreground">{currentRole.toUpperCase()}</strong>
              </span>
            </div>
          </div>

          {!canAssignSuperAdmin && (
            <Alert variant="info" compact>
              Hanya Super Admin yang dapat menetapkan atau mencabut hak akses Super Admin.
            </Alert>
          )}

          <div className="space-y-2">
            <span className="block text-xs font-semibold text-foreground">Pilih Role Baru:</span>
            <div className="flex flex-col gap-2">
              {visibleOptions.map((opt) => {
                const disabledOption = Boolean(opt.requiresSuperAdmin && !canAssignSuperAdmin)
                const isSelected = targetRole === opt.value
                return (
                  <label
                    key={opt.value}
                    className={cn(
                      'flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition-colors',
                      isSelected
                        ? 'border-brand-line bg-brand-soft/60'
                        : 'border-border bg-card hover:bg-muted/40',
                      (disabledOption || isSubmitting) && 'cursor-not-allowed opacity-60'
                    )}
                  >
                    <input
                      type="radio"
                      name="userRole"
                      value={opt.value}
                      checked={isSelected}
                      disabled={disabledOption || isSubmitting}
                      onChange={() => setTargetRole(opt.value)}
                      className="mt-0.5 h-4 w-4 shrink-0 accent-primary"
                    />
                    <div className="min-w-0">
                      <strong className="block text-sm font-semibold text-foreground">
                        {opt.title}
                      </strong>
                      <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">
                        {opt.description}
                      </span>
                    </div>
                  </label>
                )
              })}
            </div>
          </div>
        </div>
      )}
    </Modal>
  )
}
