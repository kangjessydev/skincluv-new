// src/components/legal/LegalDocumentShell.tsx
// Shell bersama halaman dokumen hukum statis TSX (Invarian 22 zero-runtime-parser) — Tailwind CSS v4.

import { useState, type ReactNode } from 'react'
import { ChevronDown, ChevronRight, Clock, List, ShieldCheck } from 'lucide-react'
import { useDocumentScrollSpy } from '@/hooks/useDocumentScrollSpy'
import {
  Badge,
  Card,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui'
import { cn } from '@/lib/utils'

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

const CALLOUT_STYLES: Record<LegalCalloutBanner['variant'], string> = {
  danger: 'border-destructive/30 bg-danger-soft text-foreground',
  info: 'border-info/25 bg-info-soft text-foreground',
  warning: 'border-gold-line bg-gold-soft text-foreground',
}

const CALLOUT_ICON_STYLES: Record<LegalCalloutBanner['variant'], string> = {
  danger: 'text-destructive',
  info: 'text-info',
  warning: 'text-gold',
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

  const currentClause = clauses.find((c) => c.id === activeSection) ?? clauses[0]

  return (
    <div className="bg-background py-10 pb-24 sm:py-14 lg:py-16 lg:pb-16">
      <section className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <header className="mb-7 max-w-3xl space-y-3">
          <Badge variant="brand" icon={badgeIcon}>
            {badgeLabel}
          </Badge>
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
            {title}
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">{lead}</p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1 text-xs font-semibold text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              <span>{updatedAt}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              <span>{scopeText}</span>
            </span>
          </div>
        </header>

        {beforeLayoutSlot}

        {calloutBanner && (
          <div
            className={cn(
              'mb-6 flex items-start gap-3 rounded-2xl border p-4 text-sm leading-relaxed',
              CALLOUT_STYLES[calloutBanner.variant]
            )}
          >
            <div className={cn('mt-0.5 shrink-0', CALLOUT_ICON_STYLES[calloutBanner.variant])}>
              {calloutBanner.icon}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <div className="font-bold text-foreground">{calloutBanner.title}</div>
                <button
                  type="button"
                  onClick={() => setAlertExpanded((prev) => !prev)}
                  aria-expanded={alertExpanded}
                  aria-label={
                    alertExpanded ? calloutBanner.collapseLabel : calloutBanner.expandLabel
                  }
                  className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-foreground/10 bg-card/80 px-2.5 py-1 text-xs font-bold text-foreground transition-colors duration-150 hover:bg-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:hidden"
                >
                  <span>{alertExpanded ? 'Tutup' : 'Detail'}</span>
                  <ChevronDown
                    className={cn(
                      'h-3.5 w-3.5 transition-transform duration-150',
                      alertExpanded && 'rotate-180'
                    )}
                    aria-hidden="true"
                  />
                </button>
              </div>
              <p
                className={cn(
                  'mt-1.5 text-xs leading-relaxed text-foreground/85 sm:text-sm md:block',
                  !alertExpanded && 'hidden'
                )}
              >
                {calloutBanner.message}
              </p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          {/* Desktop Sticky TOC Sidebar */}
          <aside className="hidden lg:sticky lg:top-24 lg:col-span-4 lg:block xl:col-span-3">
            <Card padding="sm" className="space-y-3">
              <div className="border-b border-border pb-2.5 text-xs font-extrabold uppercase tracking-wider text-foreground">
                {tocTitle}
              </div>

              <nav className="flex flex-col gap-1" aria-label={tocTitle}>
                {clauses.map((c) => {
                  const isActive = activeSection === c.id
                  return (
                    <button
                      type="button"
                      key={c.id}
                      onClick={() => scrollTo(c.id)}
                      aria-current={isActive ? 'location' : undefined}
                      className={cn(
                        'flex w-full cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-2 text-left text-xs font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                        isActive
                          ? 'bg-brand-soft text-brand-foreground'
                          : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                      )}
                    >
                      <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span className="truncate">
                        <span className="tabular-nums">{c.num}.</span> {c.title}
                      </span>
                    </button>
                  )
                })}
              </nav>

              <div className="flex items-start gap-2 rounded-xl border border-border/80 bg-muted/50 p-3">
                {sidebarNoteIcon}
                <p className="m-0 text-xs leading-relaxed text-muted-foreground [&_a]:font-semibold [&_a]:text-primary [&_a]:hover:underline">
                  {sidebarNote}
                </p>
              </div>
            </Card>
          </aside>

          {/* Legal Clauses Article */}
          <article className="min-w-0 lg:col-span-8 xl:col-span-9">
            <Card className="divide-y divide-border p-5 sm:p-8">
              {clauses.map((clause) => (
                <section
                  key={clause.id}
                  id={clause.id}
                  className="scroll-mt-24 py-6 first:pt-0 last:pb-0 [&_a]:font-semibold [&_a]:text-primary [&_a]:underline-offset-2 [&_a:hover]:underline [&_code]:rounded [&_code]:bg-muted [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:text-xs [&_code]:text-foreground [&_strong]:text-foreground"
                >
                  <h2 className="mb-3 font-display text-lg font-extrabold tracking-tight text-foreground sm:text-xl">
                    {clause.heading}
                  </h2>
                  {clause.content}
                </section>
              ))}
            </Card>
          </article>
        </div>

        {/* Mobile Floating TOC Button */}
        <button
          type="button"
          onClick={() => setTocDrawerOpen(true)}
          aria-label={`Buka ${tocTitle}`}
          aria-expanded={tocDrawerOpen}
          className="fixed bottom-5 right-4 z-30 inline-flex cursor-pointer items-center gap-2 rounded-full border border-brand-line bg-primary px-4 py-2.5 text-xs font-bold text-primary-foreground shadow-md transition-transform duration-150 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:hidden"
        >
          <List className="h-4 w-4" aria-hidden="true" />
          <span>Daftar Isi</span>
          <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-card/20 px-1 text-[11px] font-extrabold tabular-nums">
            {currentClause?.num}
          </span>
        </button>

        {/* Mobile TOC Sheet */}
        <Sheet open={tocDrawerOpen} onOpenChange={setTocDrawerOpen}>
          <SheetContent side="right" className="flex w-[min(88vw,340px)] flex-col p-5">
            <SheetHeader className="border-b border-border pb-3 text-left">
              <SheetTitle className="flex items-center gap-2 text-base font-bold text-foreground">
                {drawerIcon}
                <span>{tocTitle}</span>
              </SheetTitle>
              <SheetDescription className="text-xs text-muted-foreground">
                {drawerPrompt}
              </SheetDescription>
            </SheetHeader>

            <div className="mt-4 flex flex-1 flex-col gap-1.5 overflow-y-auto">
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
                    className={cn(
                      'flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      isActive
                        ? 'border-brand-line bg-brand-soft text-brand-foreground'
                        : 'border-border bg-card text-foreground hover:bg-muted/60'
                    )}
                  >
                    <div className="flex min-w-0 flex-1 items-start gap-2">
                      <span
                        className={cn(
                          'font-extrabold tabular-nums',
                          isActive ? 'text-primary' : 'text-muted-foreground'
                        )}
                      >
                        {c.num}.
                      </span>
                      <span className="leading-snug">{c.title}</span>
                    </div>
                    <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                  </button>
                )
              })}
            </div>

            <div className="mt-4 flex items-start gap-2 rounded-xl border border-border/80 bg-muted/50 p-3">
              {sidebarNoteIcon}
              <p className="m-0 text-xs leading-relaxed text-muted-foreground [&_a]:font-semibold [&_a]:text-primary [&_a]:hover:underline">
                {sidebarNote}
              </p>
            </div>
          </SheetContent>
        </Sheet>
      </section>
    </div>
  )
}
