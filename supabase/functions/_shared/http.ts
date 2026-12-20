// _shared/http.ts
// Shared CORS-aware JSON response helpers for Skincluv Edge Functions.

import { getCorsHeaders } from './cors.ts'

export function jsonResponse(req: Request, body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' },
    status,
  })
}

export function jsonError(req: Request, message: string, status: number, code?: string): Response {
  return jsonResponse(req, { success: false, error: message, ...(code ? { code } : {}) }, status)
}
