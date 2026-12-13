// src/components/legal/LegalDocumentShell.tsx
// Shell bersama halaman dokumen hukum statis (TOC sticky, mobile dialog drawer WCAG, zero inline styles).

import { useEffect, useState, type ReactNode } from 'react'
import { ChevronDown, ChevronRight, Clock, List, ShieldCheck, X } from 'lucide-react'
import { useDocumentScrollSpy } from '@/hooks/useDocumentScrollSpy'

export interface LegalClauseSection {
  id: string
  num: string
  title: string
  heading: ReactNode
  content: ReactNode
}

export interface LegalCalloutBanner {
  variant: 'danger' | 'info' | 'warning'
  icon: ReactNode
  title: string
  message: ReactNode
  expandLabel: string
  collapseLabel: string
}

interface LegalDocumentShellProps {
  badgeIcon: ReactNode
  badgeLabel: string
  title: ReactNode
  lead: ReactNode
  updatedAt: string
  scopeText: string
  tocTitle: string
  drawerPrompt: string
  drawerIcon: ReactNode
  clauses: readonly LegalClauseSection[]
  sidebarNoteIcon: ReactNode
  sidebarNote: ReactNode
  beforeLayoutSlot?: ReactNode
  calloutBanner?: LegalCalloutBanner
}

export function LegalDocumentShell({
  badgeIcon,
  badgeLabel,
  title,
  lead,
  updatedAt,
  scopeText,
  tocTitle,
  drawerPrompt,
  drawerIcon,
  clauses,
  sidebarNoteIcon,
  sidebarNote,
  beforeLayoutSlot,
  calloutBanner,
}: LegalDocumentShellProps) {
  const { activeSection, scrollTo } = useDocumentScrollSpy(clauses.map((c) => c.id))
  const [alertExpanded, setAlertExpanded] = useState(false)
  const [tocDrawerOpen, setTocDrawerOpen] = useState(false)

  useEffect(() => {
    if (!tocDrawerOpen) {
      document.body.style.overflow = ''
      return
    }

    document.body.style.overflow = 'hidden'
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setTocDrawerOpen(false)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = ''
    }
  }, [tocDrawerOpen])

  const currentClause = clauses.find((c) => c.id === activeSection) ?? clauses[0]
  const closeDrawerLabel = `Tutup ${tocTitle.toLowerCase()}`
  const openDrawerLabel = `Buka ${tocTitle}`

  return (
    <div className="cluv-page cluv-surface-public">
      <section className="cluv-section">
        <div className="cluv-container cluv-doc-container">
          <header className="cluv-section-header is-left cluv-mb-5 cluv-doc-header">
            <div className="cluv-badge is-teal cluv-mb-3">
              {badgeIcon}
              <span>{badgeLabel}</span>
            </div>
            <h1 className="cluv-title-hero cluv-mb-3">{title}</h1>
            <p className="cluv-lead cluv-mb-3">{lead}</p>
            <div className="cluv-meta-bar cluv-mb-5">
              <div className="cluv-meta-item">
                <Clock size={14} />
                <span>{updatedAt}</span>
              </div>
              <div className="cluv-meta-item">
                <ShieldCheck size={14} />
                <span>{scopeText}</span>
              </div>
            </div>
          </header>

          {beforeLayoutSlot}

          {calloutBanner && (
            <div
              className={`cluv-alert is-${calloutBanner.variant} is-collapsible ${
                alertExpanded ? 'is-expanded' : 'is-collapsed'
              } cluv-mb-6`}
            >
              {calloutBanner.icon}
              <div className="cluv-alert-content">
                <div className="cluv-alert-header">
                  <div className="cluv-alert-title cluv-m-0">{calloutBanner.title}</div>
                  <button
                    type="button"
                    className="cluv-alert-toggle-btn"
                    onClick={() => setAlertExpanded((prev) => !prev)}
                    aria-expanded={alertExpanded}
                    aria-label={alertExpanded ? calloutBanner.collapseLabel : calloutBanner.expandLabel}
                  >
                    <span>{alertExpanded ? 'Tutup' : 'Detail'}</span>
                    <ChevronDown size={14} />
                  </button>
                </div>
                <p className="cluv-alert-message cluv-mt-2 cluv-caption cluv-line-normal">
                  {calloutBanner.message}
                </p>
              </div>
            </div>
          )}

          <div className="cluv-doc-layout">
            <aside className="cluv-doc-sidebar cluv-hide-mobile">
              <div className="cluv-card is-compact">
                <div className="cluv-font-bold cluv-mb-3 cluv-pb-2 cluv-doc-toc-heading">{tocTitle}</div>

                <nav className="cluv-flex-col cluv-gap-1" aria-label={tocTitle}>
                  {clauses.map((c) => {
                    const isActive = activeSection === c.id
                    return (
                      <button
                        type="button"
                        key={c.id}
                        onClick={() => scrollTo(c.id)}
                        aria-current={isActive ? 'location' : undefined}
                        className={`cluv-doc-toc-link ${isActive ? 'is-active' : ''}`}
                      >
                        <ChevronRight size={14} />
                        <span className="cluv-truncate">
                          <span className="cluv-tabular-nums">{c.num}.</span> {c.title}
                        </span>
                      </button>
                    )
                  })}
                </nav>

                <div className="cluv-card-note cluv-mt-4">
                  {sidebarNoteIcon}
                  <p className="cluv-caption cluv-text-muted cluv-line-normal">{sidebarNote}</p>
                </div>
              </div>
            </aside>

            <article className="cluv-card cluv-doc-article">
              {clauses.map((clause) => (
                <section key={clause.id} id={clause.id} className="cluv-doc-section">
                  <h2 className="cluv-title-card cluv-mb-3">{clause.heading}</h2>
                  {clause.content}
                </section>
              ))}
            </article>
          </div>

          <button
            type="button"
            className="cluv-fab cluv-hide-desktop"
            onClick={() => setTocDrawerOpen(true)}
            aria-label={openDrawerLabel}
            aria-expanded={tocDrawerOpen}
            aria-controls="legal-toc-drawer"
          >
            <List size={18} />
            <span>Daftar Isi</span>
            <span className="cluv-fab-badge cluv-tabular-nums">{currentClause?.num}</span>
          </button>

          <div
            className={`cluv-drawer-backdrop cluv-hide-desktop ${tocDrawerOpen ? 'is-open' : ''}`}
            onClick={() => setTocDrawerOpen(false)}
            aria-hidden={!tocDrawerOpen}
          >
            <div
              id="legal-toc-drawer"
              role="dialog"
              aria-modal="true"
              aria-label={tocTitle}
              className="cluv-drawer"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="cluv-drawer-header">
                <div className="cluv-flex-row cluv-gap-2">
                  {drawerIcon}
                  <h3 className="cluv-drawer-title">{tocTitle}</h3>
                </div>
                <button
                  type="button"
                  className="cluv-drawer-close"
                  onClick={() => setTocDrawerOpen(false)}
                  aria-label={closeDrawerLabel}
                >
                  <X size={18} />
                </button>
              </div>

              <div className="cluv-drawer-body">
                <p className="cluv-caption cluv-text-muted cluv-mb-2">{drawerPrompt}</p>

                <div className="cluv-flex-col cluv-gap-2">
                  {clauses.map((c) => {
                    const isActive = activeSection === c.id
                    return (
                      <button
                        type="button"
                        key={c.id}
                        onClick={() => {
                          scrollTo(c.id)
                          setTocDrawerOpen(false)
                        }}
                        aria-current={isActive ? 'location' : undefined}
                        className={`cluv-drawer-toc-link ${isActive ? 'is-active' : ''}`}
                      >
                        <div className="cluv-flex-row cluv-gap-2 cluv-flex-1 cluv-min-w-0">
                          <span
                            className={`cluv-font-extrabold cluv-tabular-nums ${
                              isActive ? 'cluv-text-teal' : 'cluv-text-muted'
                            }`}
                          >
                            {c.num}.
                          </span>
                          <span className="cluv-line-normal">{c.title}</span>
                        </div>
                        <ChevronRight size={16} className="cluv-flex-shrink-0" />
                      </button>
                    )
                  })}
                </div>

                <div className="cluv-card-note cluv-mt-4">
                  {sidebarNoteIcon}
                  <p className="cluv-caption cluv-text-muted cluv-line-normal">{sidebarNote}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
