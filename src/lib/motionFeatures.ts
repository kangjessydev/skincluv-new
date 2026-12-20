// src/lib/motionFeatures.ts
// Fondasi Motion Hybrid Skincluv (ADR 003) — GPU-Only, domAnimation minimal (~16-20 KB gz)
// DILARANG mengimpor `domMax` atau `motion` penuh di initial bundle.

import { domAnimation } from 'motion/react'

export { domAnimation }

/** Kurva decelerate standar: elemen masuk ke layar */
export const CLUV_EASE_OUT: [number, number, number, number] = [0.16, 1, 0.3, 1]

/** Kurva accelerate standar: elemen keluar dari layar */
export const CLUV_EASE_IN: [number, number, number, number] = [0.7, 0, 0.84, 0]

/** Kurva spring lembut berbasis bezier untuk sheet & popover */
export const CLUV_EASE_SPRING_SOFT: [number, number, number, number] = [0.22, 1, 0.36, 1]

export const OVERLAY_MOTION = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: 0.18, ease: CLUV_EASE_OUT } },
  exit: { opacity: 0, transition: { duration: 0.14, ease: CLUV_EASE_IN } },
} as const

export const MODAL_MOTION = {
  initial: { opacity: 0, scale: 0.96, y: 8 },
  animate: { opacity: 1, scale: 1, y: 0, transition: { duration: 0.2, ease: CLUV_EASE_OUT } },
  exit: { opacity: 0, scale: 0.97, y: 6, transition: { duration: 0.14, ease: CLUV_EASE_IN } },
} as const

export const SHEET_MOTION = {
  initial: { opacity: 0.85, y: '100%' },
  animate: { opacity: 1, y: 0, transition: { duration: 0.24, ease: CLUV_EASE_OUT } },
  exit: { opacity: 0.85, y: '100%', transition: { duration: 0.16, ease: CLUV_EASE_IN } },
} as const

export const TOAST_MOTION = {
  initial: { opacity: 0, y: 12, scale: 0.97 },
  animate: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.22, ease: CLUV_EASE_OUT } },
  exit: { opacity: 0, y: 8, scale: 0.97, transition: { duration: 0.15, ease: CLUV_EASE_IN } },
} as const

export const DROPDOWN_MOTION = {
  initial: { opacity: 0, scale: 0.96, y: -4 },
  animate: { opacity: 1, scale: 1, y: 0, transition: { duration: 0.16, ease: CLUV_EASE_OUT } },
  exit: { opacity: 0, scale: 0.97, y: -4, transition: { duration: 0.12, ease: CLUV_EASE_IN } },
} as const
