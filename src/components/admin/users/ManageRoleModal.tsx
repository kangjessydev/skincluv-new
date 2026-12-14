import { useEffect, useId, useState } from 'react'
import { Shield, X } from 'lucide-react'
import { Alert } from '@/components/ui'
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
  const titleId = useId()

  useEffect(() => {
    if (user) {
      setTargetRole(user.role || 'customer')
    }
  }, [user])

  if (!user) return null

  const currentRole = user.role || 'customer'
  const visibleOptions = ROLE_OPTIONS.filter(
    (opt) => !opt.requiresSuperAdmin || canAssignSuperAdmin || currentRole === opt.value
  )

  return (
    <div
      className="cluv-modal-overlay"
      onClick={() => {
        if (!isSubmitting) onClose()
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="cluv-modal-box admin-modal-box-md"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="cluv-modal-header">
          <div className="admin-modal-header-title">
            <Shield size={18} className="cluv-text-teal" />
            <h3 id={titleId} className="cluv-modal-title">
              Kelola Hak Akses Role
            </h3>
          </div>
          <button
            type="button"
            className="cluv-modal-close"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Tutup dialog hak akses"
          >
            <X size={18} />
          </button>
        </div>

        <div className="cluv-modal-body">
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

        <div className="cluv-modal-footer">
          <button
            type="button"
            className="cluv-btn is-outline is-sm"
            onClick={onClose}
            disabled={isSubmitting}
          >
            Batal
          </button>
          <button
            type="button"
            className="cluv-btn is-primary is-sm"
            onClick={() => void onSubmit(user, targetRole)}
            disabled={isSubmitting || targetRole === currentRole}
          >
            {isSubmitting ? 'Menyimpan...' : 'Simpan Hak Akses'}
          </button>
        </div>
      </div>
    </div>
  )
}
