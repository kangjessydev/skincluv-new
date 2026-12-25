// src/config/featureFlags.ts
// Centralized Stage 0 pivot feature flags (ADR 005 — Invariant 24).
// Historical code and DB constraints are preserved intact behind these flags.

export const ENABLE_FACE_SCAN = import.meta.env.VITE_ENABLE_FACE_SCAN === 'true'
export const ENABLE_MISSIONS = false
