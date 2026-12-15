// src/components/chat/InChatConflictMatrixCard.tsx
// Deterministic DB-backed ingredient conflict matrix visual card (Invariant 6 & 19).

import { ShieldAlert } from 'lucide-react'
import type { ConflictMatrixPair, ConflictMatrixPayload } from './artifactTypes'

interface InChatConflictMatrixCardProps {
  payload: ConflictMatrixPayload
}

const SEVERITY_META: Record<ConflictMatrixPair['severity'], { badgeClass: string; label: string }> = {
  hindari: { badgeClass: 'is-rose', label: 'Hindari Digabung' },
  pisahkan: { badgeClass: 'is-gold', label: 'Pisahkan Waktu' },
  hati: { badgeClass: 'is-info', label: 'Perlu Hati-Hati' },
}

export default function InChatConflictMatrixCard({ payload }: InChatConflictMatrixCardProps) {
  return (
    <div className="cluv-artifact-card" role="region" aria-label="Matriks Interaksi Bahan">
      <div className="cluv-artifact-head">
        <div className="cluv-artifact-title-row">
          <span className="cluv-artifact-icon is-rose" aria-hidden="true">
            <ShieldAlert size={15} />
          </span>
          <h4 className="cluv-artifact-title">Matriks Interaksi Bahan</h4>
        </div>
        <span className="cluv-artifact-badge is-teal">Terverifikasi DB</span>
      </div>

      <div className="cluv-artifact-conflict-list">
        {payload.pairs.map((pair, idx) => {
          const meta = SEVERITY_META[pair.severity] ?? SEVERITY_META.hati
          return (
            <div key={`${pair.ingredient_a}-${pair.ingredient_b}-${idx}`} className="cluv-artifact-conflict-row">
              <div className="cluv-artifact-conflict-top">
                <span className="cluv-artifact-pair-label">
                  {pair.ingredient_a} + {pair.ingredient_b}
                </span>
                <span className={`cluv-artifact-badge ${meta.badgeClass}`}>{meta.label}</span>
              </div>
              <p className="cluv-artifact-risk-title">{pair.risk_title}</p>
              <p className="cluv-artifact-action-copy">{pair.clinical_action}</p>
              {pair.bpom_warning && (
                <p className="cluv-artifact-bpom-note">Catatan BPOM: {pair.bpom_warning}</p>
              )}
            </div>
          )
        })}
      </div>

      <p className="cluv-artifact-foot">
        {payload.source_label || 'Panduan edukasi kombinasi bahan kosmetik'} — konsultasikan ke dokter spesialis kulit bila timbul iritasi.
      </p>
    </div>
  )
}
