import type { Request } from 'express'

/**
 * Best-effort visitor IP. Vercel sets x-real-ip / x-forwarded-for to the visitor and forwards them
 * through the frontend's rewrite (docs/PLAN.md §4); the socket address is the local fallback.
 */
export function getClientIp(req: Pick<Request, 'get' | 'socket'>): string {
  const realIp = req.get('x-real-ip')?.trim()
  if (realIp !== undefined && realIp !== '') return realIp
  const forwarded = req.get('x-forwarded-for')?.split(',')[0]?.trim()
  if (forwarded !== undefined && forwarded !== '') return forwarded
  return req.socket.remoteAddress ?? 'unknown'
}
