import { useEffect, useState } from 'react'
import { Shield } from 'lucide-react'
import { Alert, Button, Modal } from '@/components/ui'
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
        <span className="admin-modal-header-title">
          <Shield size={18} className="cluv-text-teal" aria-hidden="true" />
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
        <div className="cluv-flex-col cluv-gap-4">
          <div className="admin-user-target-banner">
            <div className="admin-user-avatar sm" aria-hidden="true">
              {user.full_name?.charAt(0).toUpperCase() || 'U'}
            </div>
            <div>
              <span className="admin-user-name">
                {user.full_name || user.username || 'Pelanggan Skincluv'}
              </span>
              <span className="cluv-caption cluv-text-muted">
                Role saat ini: <strong>{currentRole.toUpperCase()}</strong>
              </span>
            </div>
          </div>

          {!canAssignSuperAdmin && (
            <Alert variant="info" compact>
              Hanya Super Admin yang dapat menetapkan atau mencabut hak akses Super Admin.
            </Alert>
          )}

          <div>
            <span className="admin-field-label">Pilih Role Baru:</span>
            <div className="admin-role-options-list">
              {visibleOptions.map((opt) => {
                const disabledOption = Boolean(opt.requiresSuperAdmin && !canAssignSuperAdmin)
                return (
                  <label
                    key={opt.value}
                    className={`admin-role-option-card ${
                      targetRole === opt.value ? 'is-selected' : ''
                    }`}
                  >
                    <input
                      type="radio"
                      name="userRole"
                      value={opt.value}
                      checked={targetRole === opt.value}
                      disabled={disabledOption || isSubmitting}
                      onChange={() => setTargetRole(opt.value)}
                      className="admin-radio-input"
                    />
                    <div>
                      <strong className="admin-role-option-title">{opt.title}</strong>
                      <span className="admin-role-option-desc">{opt.description}</span>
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
