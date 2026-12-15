// src/components/chat/InChatRoutineCard.tsx
// Interactive AM/PM skincare routine checklist card rendered from validated artifact payload.

import { useState } from 'react'
import { CheckCircle2, Circle, Moon, Sun } from 'lucide-react'
import type { RoutinePlanPayload } from './artifactTypes'

interface InChatRoutineCardProps {
  payload: RoutinePlanPayload
}

export default function InChatRoutineCard({ payload }: InChatRoutineCardProps) {
  const amSteps = Array.isArray(payload.am) ? payload.am : []
  const pmSteps = Array.isArray(payload.pm) ? payload.pm : []
  const [activeTab, setActiveTab] = useState<'am' | 'pm'>(amSteps.length > 0 ? 'am' : 'pm')
  const [checkedKeys, setCheckedKeys] = useState<Record<string, boolean>>({})

  const visibleSteps = activeTab === 'am' ? amSteps : pmSteps

  const toggleStep = (order: number) => {
    const key = `${activeTab}-${order}`
    setCheckedKeys((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  return (
    <div className="cluv-artifact-card" role="region" aria-label={payload.title}>
      <div className="cluv-artifact-head">
        <div className="cluv-artifact-title-row">
          <span className="cluv-artifact-icon is-teal" aria-hidden="true">
            {activeTab === 'am' ? <Sun size={15} /> : <Moon size={15} />}
          </span>
          <h4 className="cluv-artifact-title">{payload.title}</h4>
        </div>
        {payload.skin_type && (
          <span className="cluv-artifact-badge is-teal">{payload.skin_type}</span>
        )}
      </div>

      <div className="cluv-artifact-tabs" role="tablist" aria-label="Pilih waktu rutinitas">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'am'}
          className={`cluv-artifact-tab ${activeTab === 'am' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('am')}
        >
          <Sun size={13} aria-hidden="true" />
          <span>Pagi (AM) · {amSteps.length}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'pm'}
          className={`cluv-artifact-tab ${activeTab === 'pm' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('pm')}
        >
          <Moon size={13} aria-hidden="true" />
          <span>Malam (PM) · {pmSteps.length}</span>
        </button>
      </div>

      <div className="cluv-artifact-steps">
        {visibleSteps.length === 0 ? (
          <p className="cluv-artifact-action-copy">Belum ada langkah terjadwal untuk waktu ini.</p>
        ) : (
          visibleSteps.map((step) => {
            const key = `${activeTab}-${step.order}`
            const isChecked = Boolean(checkedKeys[key])
            return (
              <button
                key={key}
                type="button"
                aria-pressed={isChecked}
                className={`cluv-artifact-step ${isChecked ? 'is-checked' : ''}`}
                onClick={() => toggleStep(step.order)}
              >
                <span className="cluv-artifact-step-check" aria-hidden="true">
                  {isChecked ? <CheckCircle2 size={16} /> : <Circle size={16} />}
                </span>
                <div className="cluv-artifact-step-body">
                  <div className="cluv-artifact-step-head">
                    <span className="cluv-artifact-step-name">
                      {step.order}. {step.step}
                    </span>
                    <span className="cluv-artifact-step-type">{step.product_type}</span>
                  </div>
                  {step.key_active && (
                    <span className="cluv-artifact-chip">Bahan Utama: {step.key_active}</span>
                  )}
                  {step.note && <p className="cluv-artifact-step-note">{step.note}</p>}
                </div>
              </button>
            )
          })
        )}
      </div>

      {payload.note && <p className="cluv-artifact-foot">{payload.note}</p>}
    </div>
  )
}
