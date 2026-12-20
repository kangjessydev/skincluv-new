// src/utils/overlayBackStack.ts
// Pure, framework-agnostic LIFO Back-Stack Controller for Overlays (BottomSheet / Modal)
// Supports browser Back (`popstate`) closing only the topmost overlay without navigating away,
// and avoids calling `history.back()` when closed due to a route change.

export interface OverlayHistoryAdapter {
  getState: () => unknown
  pushState: (data: unknown, unused: string, url: string) => void
  back: () => void
  getHref: () => string
  getRouteKey: () => string
  addPopListener: (handler: () => void) => () => void
}

interface OverlayEntry {
  id: string
  onClose: () => void
  openedAtRoute: string
}

const OVERLAY_STATE_KEY = 'cluvOverlayId'

function readOverlayId(state: unknown): string | null {
  if (!state || typeof state !== 'object') return null
  const val = (state as Record<string, unknown>)[OVERLAY_STATE_KEY]
  return typeof val === 'string' ? val : null
}

function mergeOverlayState(state: unknown, id: string): Record<string, unknown> {
  if (state && typeof state === 'object' && !Array.isArray(state)) {
    return { ...(state as Record<string, unknown>), [OVERLAY_STATE_KEY]: id }
  }
  return { [OVERLAY_STATE_KEY]: id }
}

export function createOverlayBackStack(adapter: OverlayHistoryAdapter) {
  let seq = 0
  let pendingProgrammaticBacks = 0
  let detachListener: (() => void) | null = null
  const stack: OverlayEntry[] = []

  const handlePopState = () => {
    if (pendingProgrammaticBacks > 0) {
      pendingProgrammaticBacks--
      teardownIfIdle()
      return
    }
    if (stack.length === 0) return

    const top = stack[stack.length - 1]
    const currentId = readOverlayId(adapter.getState())
    if (currentId === top.id) return

    stack.pop()
    if (stack.length === 0 && detachListener) {
      detachListener()
      detachListener = null
    }
    top.onClose()
  }

  const ensureListener = () => {
    if (!detachListener) {
      detachListener = adapter.addPopListener(handlePopState)
    }
  }

  const teardownIfIdle = () => {
    if (stack.length === 0 && detachListener && pendingProgrammaticBacks === 0) {
      detachListener()
      detachListener = null
    }
  }

  function register(onClose: () => void, routeKeyOverride?: string): (currentRouteKeyOverride?: string) => void {
    const id = `cluv-ov-${++seq}`
    const openedAtRoute = routeKeyOverride ?? adapter.getRouteKey()
    const entry: OverlayEntry = { id, onClose, openedAtRoute }

    ensureListener()
    stack.push(entry)
    adapter.pushState(mergeOverlayState(adapter.getState(), id), '', adapter.getHref())

    let cleanedUp = false
    return (currentRouteKeyOverride?: string) => {
      if (cleanedUp) return
      cleanedUp = true

      const idx = stack.findIndex((item) => item.id === id)
      if (idx === -1) {
        teardownIfIdle()
        return
      }

      const isTop = idx === stack.length - 1
      stack.splice(idx, 1)

      const currentRoute = currentRouteKeyOverride ?? adapter.getRouteKey()
      const routeChanged = currentRoute !== entry.openedAtRoute
      const topStateMatches = readOverlayId(adapter.getState()) === id

      if (isTop && !routeChanged && topStateMatches) {
        pendingProgrammaticBacks++
        adapter.back()
        return
      }

      teardownIfIdle()
    }
  }

  return {
    register,
    getDepth: () => stack.length,
    getTopId: () => (stack.length > 0 ? stack[stack.length - 1].id : null),
  }
}

function createBrowserAdapter(): OverlayHistoryAdapter {
  return {
    getState: () => window.history.state,
    pushState: (data, unused, url) => window.history.pushState(data, unused, url),
    back: () => window.history.back(),
    getHref: () => window.location.href,
    getRouteKey: () => `${window.location.pathname}${window.location.search}`,
    addPopListener: (handler) => {
      window.addEventListener('popstate', handler)
      return () => window.removeEventListener('popstate', handler)
    },
  }
}

let sharedStack: ReturnType<typeof createOverlayBackStack> | null = null

export function getSharedOverlayBackStack() {
  if (!sharedStack) {
    sharedStack = createOverlayBackStack(createBrowserAdapter())
  }
  return sharedStack
}
