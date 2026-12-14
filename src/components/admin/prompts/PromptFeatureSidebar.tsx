import type { PromptFeatureItem, PromptVersionRecord } from './types'

interface PromptFeatureSidebarProps {
  features: PromptFeatureItem[]
  activePrompts: Record<string, PromptVersionRecord>
  selectedFeatureId: string | null
  onSelectFeature: (featureId: string) => void
}

export function PromptFeatureSidebar({
  features,
  activePrompts,
  selectedFeatureId,
  onSelectFeature,
}: PromptFeatureSidebarProps) {
  return (
    <aside className="admin-prompts-sidebar" aria-label="Daftar fitur AI terkonfigurasi">
      <div className="admin-prompts-sidebar-heading">
        Daftar Fitur AI ({features.length})
      </div>

      <div className="admin-prompts-feature-list">
        {features.map((f) => {
          const isSelected = selectedFeatureId === f.id
          const activeVer = activePrompts[f.id]

          return (
            <button
              key={f.id}
              type="button"
              aria-current={isSelected ? 'true' : undefined}
              onClick={() => onSelectFeature(f.id)}
              className={`admin-prompts-feature-item ${isSelected ? 'is-selected' : ''}`}
            >
              <div className="admin-prompts-feature-meta">
                <span className="admin-prompts-feature-name">{f.name}</span>
                {activeVer && (
                  <span className="admin-prompts-feature-version cluv-tabular-nums">
                    v{activeVer.version}
                  </span>
                )}
              </div>
              <span className="admin-prompts-feature-slug">{f.slug}</span>
            </button>
          )
        })}
      </div>
    </aside>
  )
}
