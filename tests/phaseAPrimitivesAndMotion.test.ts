// tests/phaseAPrimitivesAndMotion.test.ts
// Independent adversarial tests for Phase A (ADR 003):
// - Behavioral LIFO back-stack tests for src/utils/overlayBackStack.ts
// - Motion & bundle invariants (LazyMotion domAnimation strict, zero domMax/layoutId/transition: all)
// - Primitives exports, file size cap, zero literal color/any, font hygiene, and dev-only isolation

import { existsSync, readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import {
  createOverlayBackStack,
  type OverlayHistoryAdapter,
} from '@/utils/overlayBackStack'

const ROOT = path.resolve(import.meta.dirname, '..')

function readText(relPath: string): string {
  return readFileSync(path.join(ROOT, relPath), 'utf8')
}

function listFilesRecursive(relDir: string, extFilter: RegExp): string[] {
  const absDir = path.join(ROOT, relDir)
  if (!existsSync(absDir)) return []
  const out: string[] = []
  for (const entry of readdirSync(absDir, { withFileTypes: true })) {
    const rel = path.join(relDir, entry.name)
    if (entry.isDirectory()) {
      out.push(...listFilesRecursive(rel, extFilter))
    } else if (extFilter.test(entry.name)) {
      out.push(rel)
    }
  }
  return out
}

function stripJsComments(source: string): string {
  return source.replace(
    /\/\*[\s\S]*?\*\/|\/\/.*$|'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|`(?:\\.|[^`\\])*`/gm,
    (match) => {
      if (match.startsWith('//') || match.startsWith('/*')) return ''
      return match
    }
  )
}

function stripCssComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, '')
}

function countLines(content: string): number {
  const normalized = content.replace(/\r\n/g, '\n')
  return normalized.endsWith('\n')
    ? normalized.slice(0, -1).split('\n').length
    : normalized.split('\n').length
}

interface HistoryEntry {
  href: string
  state: unknown
}

function createMockHistoryHarness(
  initialHref = 'https://skincluv.com/chatbot',
  initialState: unknown = { userKey: 'keep-me' },
  options: { backMode?: 'async' | 'sync' | 'manual' } = {}
) {
  const backMode = options.backMode ?? 'async'
  const eventTarget = new EventTarget()
  const entries: HistoryEntry[] = [{ href: initialHref, state: initialState }]
  let cursor = 0
  let backCalls = 0
  let pushCalls = 0
  let activeListeners = 0
  let attachCalls = 0
  let detachCalls = 0
  const pendingBackQueue: Array<() => void> = []

  const dispatchPop = () => {
    eventTarget.dispatchEvent(new Event('popstate'))
  }

  const runOneBackPop = () => {
    if (cursor > 0) cursor--
    dispatchPop()
  }

  const adapter: OverlayHistoryAdapter = {
    getState: () => entries[cursor].state,
    pushState: (data, _unused, url) => {
      pushCalls++
      entries.splice(cursor + 1)
      entries.push({ href: url, state: data })
      cursor = entries.length - 1
    },
    back: () => {
      backCalls++
      if (backMode === 'sync') {
        runOneBackPop()
      } else if (backMode === 'async') {
        pendingBackQueue.push(runOneBackPop)
      }
    },
    getHref: () => entries[cursor].href,
    getRouteKey: () => {
      const parsed = new URL(entries[cursor].href)
      return `${parsed.pathname}${parsed.search}`
    },
    addPopListener: (handler) => {
      activeListeners++
      attachCalls++
      eventTarget.addEventListener('popstate', handler)
      let removed = false
      return () => {
        if (removed) return
        removed = true
        activeListeners--
        detachCalls++
        eventTarget.removeEventListener('popstate', handler)
      }
    },
  }

  return {
    adapter,
    entries,
    getCursor: () => cursor,
    getBackCalls: () => backCalls,
    getPushCalls: () => pushCalls,
    getActiveListeners: () => activeListeners,
    getAttachCalls: () => attachCalls,
    getDetachCalls: () => detachCalls,
    /** Simulates user pressing browser/hardware Back button */
    simulateUserBack: () => {
      if (cursor > 0) cursor--
      dispatchPop()
    },
    /** Simulates popstate firing without leaving the current entry */
    simulateSameStatePop: () => {
      dispatchPop()
    },
    /** Flushes queued programmatic history.back() popstate events */
    flushProgrammaticBacks: () => {
      while (pendingBackQueue.length > 0) {
        pendingBackQueue.shift()?.()
      }
    },
    /** Simulates client-side router navigation (pathname/search change, no popstate) */
    navigate: (nextHref: string, nextState: unknown = null) => {
      entries.splice(cursor + 1)
      entries.push({ href: nextHref, state: nextState })
      cursor = entries.length - 1
    },
    /** Simulates third-party history.replaceState overwriting current entry state */
    replaceCurrentState: (nextState: unknown) => {
      entries[cursor] = { ...entries[cursor], state: nextState }
    },
  }
}

describe('Phase A: overlayBackStack behavioral LIFO controller', () => {
  it('single push & popstate closes overlay exactly once and preserves existing history state', () => {
    const harness = createMockHistoryHarness('https://skincluv.com/chatbot', { userKey: 'keep-me' })
    const stack = createOverlayBackStack(harness.adapter)
    const onClose = vi.fn()

    const unregister = stack.register(onClose)
    const pushedId = stack.getTopId()

    expect(stack.getDepth()).toBe(1)
    expect(pushedId).toBeTypeOf('string')
    expect(harness.getPushCalls()).toBe(1)
    expect(harness.adapter.getState()).toEqual({ userKey: 'keep-me', cluvOverlayId: pushedId })
    expect(harness.getActiveListeners()).toBe(1)

    harness.simulateUserBack()

    expect(onClose).toHaveBeenCalledTimes(1)
    expect(stack.getDepth()).toBe(0)
    expect(stack.getTopId()).toBeNull()
    expect(harness.getBackCalls()).toBe(0)
    expect(harness.getActiveListeners()).toBe(0)
    expect(harness.adapter.getState()).toEqual({ userKey: 'keep-me' })

    // Second Back press and subsequent React unmount cleanup must not re-fire or call back()
    harness.simulateUserBack()
    unregister()
    expect(onClose).toHaveBeenCalledTimes(1)
    expect(harness.getBackCalls()).toBe(0)
  })

  it('nested LIFO stack (Modal on top of Drawer): first Back closes only Modal, second Back closes Drawer', () => {
    const harness = createMockHistoryHarness('https://skincluv.com/dashboard')
    const stack = createOverlayBackStack(harness.adapter)
    const onCloseDrawer = vi.fn()
    const onCloseModal = vi.fn()

    const unregisterDrawer = stack.register(onCloseDrawer)
    const drawerId = stack.getTopId()
    const unregisterModal = stack.register(onCloseModal)
    const modalId = stack.getTopId()

    expect(stack.getDepth()).toBe(2)
    expect(modalId).not.toBe(drawerId)
    expect(harness.getActiveListeners()).toBe(1)

    // Same-state popstate must NOT pop the topmost overlay
    harness.simulateSameStatePop()
    expect(onCloseModal).toHaveBeenCalledTimes(0)
    expect(stack.getDepth()).toBe(2)

    // First Back closes Modal only
    harness.simulateUserBack()
    expect(onCloseModal).toHaveBeenCalledTimes(1)
    expect(onCloseDrawer).toHaveBeenCalledTimes(0)
    expect(stack.getDepth()).toBe(1)
    expect(stack.getTopId()).toBe(drawerId)
    expect(harness.getActiveListeners()).toBe(1)

    // React cleanup after popstate must be a no-op
    unregisterModal()
    expect(harness.getBackCalls()).toBe(0)

    // Second Back closes Drawer
    harness.simulateUserBack()
    expect(onCloseModal).toHaveBeenCalledTimes(1)
    expect(onCloseDrawer).toHaveBeenCalledTimes(1)
    expect(stack.getDepth()).toBe(0)
    expect(stack.getTopId()).toBeNull()
    expect(harness.getActiveListeners()).toBe(0)

    unregisterDrawer()
    expect(harness.getBackCalls()).toBe(0)
  })

  it('manual close calls history.back() exactly once when history.state.cluvOverlayId matches top', () => {
    for (const backMode of ['async', 'sync'] as const) {
      const harness = createMockHistoryHarness('https://skincluv.com/scan-history', { tab: 'all' }, { backMode })
      const stack = createOverlayBackStack(harness.adapter)
      const onClose = vi.fn()

      const unregister = stack.register(onClose)
      unregister()

      expect(harness.getBackCalls()).toBe(1)
      expect(stack.getDepth()).toBe(0)
      expect(stack.getTopId()).toBeNull()

      if (backMode === 'async') harness.flushProgrammaticBacks()

      // Programmatic popstate must be swallowed, must NOT invoke onClose, and must detach idle listener
      expect(onClose).toHaveBeenCalledTimes(0)
      expect(harness.adapter.getState()).toEqual({ tab: 'all' })
      expect(harness.getCursor()).toBe(0)
      expect(harness.getActiveListeners()).toBe(0)
    }
  })

  it('nested manual close of top Modal does NOT close underlying Drawer when programmatic popstate arrives', () => {
    const harness = createMockHistoryHarness('https://skincluv.com/chatbot', null, { backMode: 'async' })
    const stack = createOverlayBackStack(harness.adapter)
    const onCloseDrawer = vi.fn()
    const onCloseModal = vi.fn()

    const unregisterDrawer = stack.register(onCloseDrawer)
    const drawerId = stack.getTopId()
    const unregisterModal = stack.register(onCloseModal)

    unregisterModal()
    expect(harness.getBackCalls()).toBe(1)
    expect(stack.getDepth()).toBe(1)
    expect(stack.getTopId()).toBe(drawerId)

    harness.flushProgrammaticBacks()
    expect(onCloseDrawer).toHaveBeenCalledTimes(0)
    expect(onCloseModal).toHaveBeenCalledTimes(0)
    expect(stack.getDepth()).toBe(1)
    expect(harness.getActiveListeners()).toBe(1)

    // Subsequent user Back still closes Drawer properly
    harness.simulateUserBack()
    expect(onCloseDrawer).toHaveBeenCalledTimes(1)
    expect(stack.getDepth()).toBe(0)
    expect(harness.getActiveListeners()).toBe(0)

    unregisterDrawer()
    expect(harness.getBackCalls()).toBe(1)
  })

  it('nested manual close of top Modal then bottom Drawer detaches popstate listener to 0', () => {
    const harness = createMockHistoryHarness('https://skincluv.com/chatbot', null, { backMode: 'async' })
    const stack = createOverlayBackStack(harness.adapter)

    const unregisterDrawer = stack.register(vi.fn())
    const unregisterModal = stack.register(vi.fn())

    unregisterModal()
    expect(harness.getActiveListeners()).toBe(1)
    harness.flushProgrammaticBacks()
    expect(harness.getActiveListeners()).toBe(1)

    unregisterDrawer()
    expect(harness.getActiveListeners()).toBe(1)
    harness.flushProgrammaticBacks()
    expect(harness.getActiveListeners()).toBe(0)
    expect(harness.getBackCalls()).toBe(2)
  })

  it('route change (pathname or search) skips history.back() completely', () => {
    // Case A: pathname change
    const pathHarness = createMockHistoryHarness('https://skincluv.com/chatbot')
    const pathStack = createOverlayBackStack(pathHarness.adapter)
    const onCloseA = vi.fn()
    const unregisterA = pathStack.register(onCloseA, '/chatbot')
    pathHarness.navigate('https://skincluv.com/dashboard')
    unregisterA('/dashboard')

    expect(pathHarness.getBackCalls()).toBe(0)
    expect(pathStack.getDepth()).toBe(0)
    expect(pathHarness.getActiveListeners()).toBe(0)
    expect(pathHarness.adapter.getHref()).toBe('https://skincluv.com/dashboard')

    // Case B: search query change on same pathname
    const searchHarness = createMockHistoryHarness('https://skincluv.com/scan-history')
    const searchStack = createOverlayBackStack(searchHarness.adapter)
    const onCloseB = vi.fn()
    const unregisterB = searchStack.register(onCloseB)
    searchHarness.navigate('https://skincluv.com/scan-history?tab=produk')
    unregisterB()

    expect(searchHarness.getBackCalls()).toBe(0)
    expect(searchStack.getDepth()).toBe(0)
    expect(searchHarness.getActiveListeners()).toBe(0)
    expect(searchHarness.adapter.getHref()).toBe('https://skincluv.com/scan-history?tab=produk')
    expect(onCloseA).not.toHaveBeenCalled()
    expect(onCloseB).not.toHaveBeenCalled()
  })

  it('double-close and repeated cleanup calls are strictly idempotent', () => {
    const harness = createMockHistoryHarness('https://skincluv.com/missions', null, { backMode: 'async' })
    const stack = createOverlayBackStack(harness.adapter)
    const onClose = vi.fn()

    const unregister = stack.register(onClose)
    unregister()
    unregister()
    unregister()

    expect(harness.getBackCalls()).toBe(1)
    expect(stack.getDepth()).toBe(0)

    harness.flushProgrammaticBacks()
    expect(onClose).toHaveBeenCalledTimes(0)
    expect(harness.getActiveListeners()).toBe(0)
  })

  it('closing a non-top (bottom) overlay does not call history.back() and Back still closes remaining top overlay once', () => {
    const harness = createMockHistoryHarness('https://skincluv.com/profile')
    const stack = createOverlayBackStack(harness.adapter)
    const onCloseDrawer = vi.fn()
    const onCloseModal = vi.fn()

    const unregisterDrawer = stack.register(onCloseDrawer)
    stack.register(onCloseModal)
    const modalId = stack.getTopId()

    // Close bottom overlay (Drawer) while Modal is still on top
    unregisterDrawer()
    expect(harness.getBackCalls()).toBe(0)
    expect(stack.getDepth()).toBe(1)
    expect(stack.getTopId()).toBe(modalId)

    // User presses Back: must close Modal cleanly without calling Drawer handler
    harness.simulateUserBack()
    expect(onCloseModal).toHaveBeenCalledTimes(1)
    expect(onCloseDrawer).toHaveBeenCalledTimes(0)
    expect(stack.getDepth()).toBe(0)
    expect(harness.getActiveListeners()).toBe(0)

    // Extra Back press over orphaned entry must stay silent
    harness.simulateUserBack()
    expect(onCloseModal).toHaveBeenCalledTimes(1)
    expect(onCloseDrawer).toHaveBeenCalledTimes(0)
  })

  it('handles non-object initial history.state and third-party replaceState cleanly', () => {
    for (const weirdState of [null, 'raw-string', ['arr'], 42]) {
      const harness = createMockHistoryHarness('https://skincluv.com/faq', weirdState)
      const stack = createOverlayBackStack(harness.adapter)
      const unregister = stack.register(vi.fn())
      expect(harness.adapter.getState()).toEqual({ cluvOverlayId: stack.getTopId() })

      // Third-party overwrites state so cluvOverlayId no longer matches
      harness.replaceCurrentState({ unrelated: true })
      unregister()
      expect(harness.getBackCalls()).toBe(0)
      expect(stack.getDepth()).toBe(0)
      expect(harness.getActiveListeners()).toBe(0)
    }
  })

  it('repeated manual open/close cycles never accumulate duplicate popstate listeners', () => {
    const harness = createMockHistoryHarness('https://skincluv.com/chatbot', null, { backMode: 'async' })
    const stack = createOverlayBackStack(harness.adapter)

    for (let i = 0; i < 10; i++) {
      const unregister = stack.register(vi.fn())
      unregister()
      harness.flushProgrammaticBacks()
    }

    expect(harness.getBackCalls()).toBe(10)
    expect(stack.getDepth()).toBe(0)
    expect(harness.getActiveListeners()).toBe(0)
    expect(harness.getAttachCalls()).toBe(10)
    expect(harness.getDetachCalls()).toBe(10)
  })
})

describe('Phase A: Motion & bundle invariant guards', () => {
  it('src/main.tsx wraps app in MotionConfig reducedMotion="user" and LazyMotion features={domAnimation} strict', () => {
    const main = stripJsComments(readText('src/main.tsx'))
    expect(main).toMatch(/<MotionConfig\s+reducedMotion="user"\s*>/)
    expect(main).toMatch(/<LazyMotion\s+features=\{domAnimation\}\s+strict\s*>/)
    expect(main).toMatch(/import\s*\{\s*domAnimation\s*\}\s*from\s*['"]@\/lib\/motionFeatures['"]/)
  })

  it('src/ has zero raw motion imports, zero domMax, zero framer-motion, and zero layoutId', () => {
    const sourceFiles = listFilesRecursive('src', /\.(ts|tsx)$/)
    expect(sourceFiles.length).toBeGreaterThan(50)

    const violations: string[] = []
    for (const rel of sourceFiles) {
      const code = stripJsComments(readText(rel))

      if (/\bfrom\s+['"]framer-motion['"]/.test(code)) {
        violations.push(`${rel}: imports legacy framer-motion`)
      }
      if (/\bdomMax\b/.test(code)) {
        violations.push(`${rel}: references domMax`)
      }
      if (/\blayoutId\b/.test(code)) {
        violations.push(`${rel}: uses layoutId`)
      }
      if (/import\s*\{[^}]*\bmotion\b[^}]*\}\s*from\s*['"]motion\/react['"]/.test(code)) {
        violations.push(`${rel}: raw import { motion } from 'motion/react'`)
      }
      if (
        rel !== path.join('src', 'lib', 'motionFeatures.ts') &&
        /import\s*\{[^}]*\bdomAnimation\b[^}]*\}\s*from\s*['"]motion\/react['"]/.test(code)
      ) {
        violations.push(`${rel}: imports domAnimation outside src/lib/motionFeatures.ts`)
      }
    }

    expect(violations).toEqual([])
  })

  it('src/index.css and src/**/*.{ts,tsx} have zero transition: all / transition-all declarations', () => {
    expect(existsSync(path.join(ROOT, 'src/styles/cluv'))).toBe(false)
    const cssFiles = [...listFilesRecursive('src', /\.css$/)]
    expect(cssFiles).toEqual(['src/index.css'])

    const violations: string[] = []
    for (const rel of cssFiles) {
      const css = stripCssComments(readText(rel))
      if (/transition\s*:\s*all\b/i.test(css) || /transition-property\s*:\s*all\b/i.test(css)) {
        violations.push(rel)
      }
    }
    for (const rel of listFilesRecursive('src', /\.(ts|tsx)$/)) {
      const code = readText(rel)
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .split(/\r?\n/)
        .filter((line) => !line.trimStart().startsWith('//'))
        .join('\n')
      if (/\btransition-all\b|transition\s*:\s*all\b/i.test(code)) {
        violations.push(rel)
      }
    }

    expect(violations).toEqual([])
  })

  it('src/index.css includes global prefers-reduced-motion guard targeting *, *::before, *::after', () => {
    expect(existsSync(path.join(ROOT, 'src/styles/cluv/animations.css'))).toBe(false)
    const css = stripCssComments(readText('src/index.css'))
    expect(css).toMatch(
      /@media\s*\(\s*prefers-reduced-motion\s*:\s*reduce\s*\)\s*\{[\s\S]*?\*\s*,\s*\*::before\s*,\s*\*::after\s*\{[\s\S]*?animation-duration\s*:\s*0\.01ms\s*!important[\s\S]*?transition-duration\s*:\s*0\.01ms\s*!important/
    )
  })

  it('Modal & BottomSheet replace deleted modals.css with overscroll-contain (and Modal avoids height/max-height transitions)', () => {
    expect(existsSync(path.join(ROOT, 'src/styles/cluv/components/modals.css'))).toBe(false)
    const modal = stripJsComments(readText('src/components/ui/Modal.tsx'))
    expect(modal).toContain('overscroll-contain')
    expect(modal).not.toMatch(/transition-\[[^\]]*(?:max-)?height/i)

    const bottomSheet = stripJsComments(readText('src/components/ui/BottomSheet.tsx'))
    expect(bottomSheet).toContain('overscroll-contain')
    expect(bottomSheet).not.toMatch(/transition-\[[^\]]*(?:max-)?height/i)
  })
})

describe('Phase A: Primitives, font hygiene, specificity & isolation guards', () => {
  it('src/components/ui/index.ts exports all Phase A primitives and required shared components', () => {
    const barrel = stripJsComments(readText('src/components/ui/index.ts'))
    const requiredExports = [
      'Modal',
      'ConfirmDialog',
      'Tabs',
      'TabsPanel',
      'DropdownMenu',
      'PageHeader',
      'Field',
      'Input',
      'Select',
      'Textarea',
      'DataTable',
      'Card',
      'Badge',
      'Button',
      'Alert',
      'BottomSheet',
      'Toast',
      'CoinConfirmModal',
      'LoadingScreen',
      'PageLoader',
      'ErrorBoundary',
    ]

    for (const symbol of requiredExports) {
      expect(barrel, `Missing export ${symbol} in src/components/ui/index.ts`).toMatch(
        new RegExp(`\\b${symbol}\\b`)
      )
    }
  })

  it('all new/updated Phase A TS/TSX files stay <= 300 lines with zero any and zero literal colors', () => {
    const primitiveTsxFiles = [
      'src/components/ui/Modal.tsx',
      'src/components/ui/ConfirmDialog.tsx',
      'src/components/ui/Tabs.tsx',
      'src/components/ui/DropdownMenu.tsx',
      'src/components/ui/PageHeader.tsx',
      'src/components/ui/Field.tsx',
      'src/components/ui/FormInputs.tsx',
      'src/components/ui/DataTable.tsx',
      'src/components/ui/BottomSheet.tsx',
      'src/components/ui/Button.tsx',
      'src/components/ui/Card.tsx',
      'src/components/ui/Badge.tsx',
      'src/components/ui/Separator.tsx',
      'src/components/ui/Sheet.tsx',
      'src/components/ui/SkeletonLoader.tsx',
      'src/components/ui/Alert.tsx',
      'src/components/ui/Toast.tsx',
      'src/components/ui/index.ts',
    ]
    const supportTsFiles = [
      'src/utils/overlayBackStack.ts',
      'src/hooks/useOverlayBackClose.ts',
      'src/lib/motionFeatures.ts',
      'src/main.tsx',
    ]

    const allFiles = [...primitiveTsxFiles, ...supportTsFiles]
    const violations: string[] = []

    for (const rel of allFiles) {
      const raw = readText(rel)
      const lines = countLines(raw)
      if (lines > 300) {
        violations.push(`${rel}: ${lines} lines exceeds 300`)
      }

      const code = stripJsComments(raw)
      if (/:\s*any\b|\bas\s+any\b|<any>|Array<any>|Record<[^>]*\bany\b|\bany\[\]/.test(code)) {
        violations.push(`${rel}: contains explicit any`)
      }

      if (primitiveTsxFiles.includes(rel) && /#[0-9a-fA-F]{3,8}\b|\brgba?\s*\(/i.test(code)) {
        violations.push(`${rel}: contains hardcoded #hex or rgb/rgba literal`)
      }
    }

    expect(existsSync(path.join(ROOT, 'src/styles/cluv/components/primitives.css'))).toBe(false)

    expect(violations).toEqual([])
  })

  it('Button.tsx uses CVA md size without CSS specificity hacks and applies active:scale-[0.97]', () => {
    expect(existsSync(path.join(ROOT, 'src/styles/cluv/components/buttons.css'))).toBe(false)
    const code = stripJsComments(readText('src/components/ui/Button.tsx'))
    expect(code).toContain('cva(')
    expect(code).toContain('active:scale-[0.97]')
    expect(code).toMatch(/md:\s*'h-10 rounded-xl px-4 text-sm'/)
    expect(code).toMatch(/size:\s*'md'/)
  })

  it('index.html uses #1f9d97 theme-color and removes Fraunces & Plus Jakarta Sans', () => {
    const html = readText('index.html')
    expect(html).toContain('<meta name="theme-color" content="#1f9d97" />')
    expect(html).not.toMatch(/Fraunces/i)
    expect(html).not.toMatch(/Plus\s+Jakarta\s+Sans/i)
  })

  it('src/index.css removes the blanket p, span, div, ... font-family override', () => {
    const css = stripCssComments(readText('src/index.css'))
    expect(css).not.toMatch(
      /p\s*,\s*span\s*,\s*div\s*,\s*input\s*,\s*button\s*,\s*select\s*,\s*textarea\s*,\s*\.font-body\s*\{[^}]*font-family\s*:\s*var\(--font-body\)/
    )
  })

  it('BottomSheet.tsx wraps Radix Sheet bottom drawer with 3-zone structure and back-close guard', () => {
    const code = stripJsComments(readText('src/components/ui/BottomSheet.tsx'))
    expect(code).toContain("from './Sheet'")
    expect(code).toContain('<Sheet')
    expect(code).toContain('side="bottom"')
    expect(code).toContain('overscroll-contain')
    expect(code).toContain('useOverlayBackClose(isOpen, onClose)')
  })

  it('DesignSystemPage and PrimitivesShowcaseSection are physically deleted with zero leaks in src/ or dist/', () => {
    expect(existsSync(path.join(ROOT, 'src/pages/DesignSystemPage.tsx'))).toBe(false)
    expect(
      existsSync(path.join(ROOT, 'src/components/design-system/PrimitivesShowcaseSection.tsx'))
    ).toBe(false)

    const router = stripJsComments(readText('src/routes/ConsumerSubRouter.tsx'))
    expect(router).not.toContain('DesignSystemPage')

    const staleRefs: string[] = []
    for (const rel of listFilesRecursive('src', /\.(ts|tsx)$/)) {
      const code = stripJsComments(readText(rel))
      if (/PrimitivesShowcaseSection|DesignSystemPage/.test(code)) staleRefs.push(rel)
    }
    expect(staleRefs).toEqual([])

    const distAssetsDir = path.join(ROOT, 'dist', 'assets')
    if (existsSync(distAssetsDir)) {
      const assetFiles = readdirSync(distAssetsDir)
      const chunkLeaks = assetFiles.filter((name) =>
        /PrimitivesShowcaseSection|DesignSystemPage/i.test(name)
      )
      expect(chunkLeaks).toEqual([])
      for (const name of assetFiles.filter((f) => f.endsWith('.js'))) {
        const bundle = readFileSync(path.join(distAssetsDir, name), 'utf8')
        expect(bundle, `Found PrimitivesShowcaseSection in ${name}`).not.toContain('PrimitivesShowcaseSection')
        expect(bundle, `Found DesignSystemPage in ${name}`).not.toContain('DesignSystemPage')
      }
    }
  })

  it('Batch A.1: ConfirmDialog supports guarded confirmTextMatch with input reset', () => {
    const code = stripJsComments(readText('src/components/ui/ConfirmDialog.tsx'))
    expect(code).toMatch(/confirmTextMatch\?\s*:\s*string/)
    expect(code).toMatch(/const\s+isMatchValid\s*=\s*!requiresMatch\s*\|\|\s*inputValue\.trim\(\)\s*===\s*expectedText/)
    expect(code).toMatch(/const\s+isConfirmDisabled\s*=\s*disabled\s*\|\|\s*loading\s*\|\|\s*!isMatchValid/)
    expect(code).toMatch(/disabled=\{isConfirmDisabled\}/)
    expect(code).toMatch(/if\s*\(isConfirmDisabled\)\s*return\s+onConfirm\(\)/)
    expect(code).toMatch(/useEffect\(\(\)\s*=>\s*\{\s*setInputValue\(''\)\s*\},\s*\[open,\s*confirmTextMatch\]\)/)
  })

  it('Batch A.1: Field automatically wires aria-describedby and aria-invalid via cloneElement', () => {
    const code = stripJsComments(readText('src/components/ui/Field.tsx'))
    expect(code).toMatch(/cloneElement\(children,\s*patch\)/)
    expect(code).toMatch(/const\s+describedBy\s*=\s*errorId\s*\?\?\s*helpId/)
    expect(code).toContain("patch['aria-describedby'] = describedBy")
    expect(code).toContain("patch['aria-invalid'] = true")
    expect(code).toMatch(/children\.props\['aria-describedby'\]\s*===\s*undefined/)
    expect(code).toMatch(/children\.props\['aria-invalid'\]\s*===\s*undefined/)
  })

  it('Batch A.1: docs.css & primitives.css are deleted and zero cluv-showcase- selectors exist in src/ or prod CSS', () => {
    expect(existsSync(path.join(ROOT, 'src/styles/cluv/components/primitives.css'))).toBe(false)
    expect(existsSync(path.join(ROOT, 'src/styles/cluv/docs.css'))).toBe(false)

    const indexCss = stripCssComments(readText('src/index.css'))
    expect(indexCss).not.toContain('cluv-showcase-')

    const distAssetsDir = path.join(ROOT, 'dist', 'assets')
    if (existsSync(distAssetsDir)) {
      const indexCssFiles = readdirSync(distAssetsDir).filter(
        (name) => /^index-.*\.css$/.test(name)
      )
      for (const name of indexCssFiles) {
        const css = readFileSync(path.join(distAssetsDir, name), 'utf8')
        expect(css, `Found cluv-showcase- in ${name}`).not.toContain('cluv-showcase-')
      }
    }
  })

  it('Batch A.1: Toast differentiates role="alert" (error/warning) vs role="status" (success/info)', () => {
    const code = stripJsComments(readText('src/components/ui/Toast.tsx'))
    expect(code).toMatch(
      /const\s+liveRole\s*=\s*variant\s*===\s*'error'\s*\|\|\s*variant\s*===\s*'warning'\s*\?\s*'alert'\s*:\s*'status'/
    )
    expect(code).toContain('role={liveRole}')
    expect(code).not.toContain('role="alert"')
  })

  it('Batch A.1: Modal.tsx header aligns multi-line titles to items-start', () => {
    const code = stripJsComments(readText('src/components/ui/Modal.tsx'))
    expect(code).toMatch(/flex shrink-0 items-start justify-between gap-3 border-b border-border/)
    expect(code).not.toMatch(/flex shrink-0 items-center justify-between gap-3 border-b border-border/)
  })
})
