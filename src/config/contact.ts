// src/config/contact.ts
// Single source of truth for official support & privacy contact email.
// Update this single constant when custom domain email is ready.

export const SUPPORT_EMAIL = 'skincluvcare@gmail.com'
export const PRIVACY_EMAIL = SUPPORT_EMAIL
export const SUPPORT_MAILTO = `mailto:${SUPPORT_EMAIL}`

export function buildSupportMailto(subject?: string): string {
  if (!subject) return SUPPORT_MAILTO
  return `${SUPPORT_MAILTO}?subject=${encodeURIComponent(subject)}`
}
