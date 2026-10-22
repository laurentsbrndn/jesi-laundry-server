import { isIP } from 'node:net'
import type { Request } from 'express'
import { env, type CLIENT_IP_HEADERS } from '../../config/env.js'
import { hashIp } from '../security/hash.js'

export type ClientIpSetting = (typeof CLIENT_IP_HEADERS)[number]
type RequestLike = Pick<Request, 'get' | 'socket'>
type Header = Exclude<ClientIpSetting, 'auto' | 'socket'>

const UNKNOWN = 'unknown'

/** A real IPv4 or IPv6 address, or undefined for anything else (blank, forged, with a port, ...). */
function validIp(value: string | undefined): string | undefined {
  const trimmed = value?.trim()
  return trimmed !== undefined && isIP(trimmed) !== 0 ? trimmed : undefined
}

/** x-real-ip holds one address; the forwarded-for headers are lists whose first entry is the client. */
function fromHeader(req: RequestLike, name: Header): string | undefined {
  const raw = req.get(name)
  return validIp(name === 'x-real-ip' ? raw : raw?.split(',')[0])
}

function fromSocket(req: RequestLike): string | undefined {
  return validIp(req.socket.remoteAddress)
}

/**
 * Builds the visitor-IP reader for one setting. An explicit header is read on its own: when it is
 * missing or is not an IP address, the socket address is used, never another header, because the
 * other headers are exactly the ones a visitor can forge when the platform does not overwrite them.
 * Behind a proxy the socket address is the proxy, so a deployment must pick the header that carries
 * the visitor (CLIENT_IP_HEADER).
 */
export function createClientIpResolver(setting: ClientIpSetting): (req: RequestLike) => string {
  return (req) => {
    switch (setting) {
      case 'socket':
        return fromSocket(req) ?? UNKNOWN
      case 'auto':
        return (
          fromHeader(req, 'x-real-ip') ??
          fromHeader(req, 'x-forwarded-for') ??
          fromSocket(req) ??
          UNKNOWN
        )
      default:
        return fromHeader(req, setting) ?? fromSocket(req) ?? UNKNOWN
    }
  }
}

/** The visitor IP for rate limits, the bot check, and the hashed IP in audit rows and inquiries. */
export const getClientIp = createClientIpResolver(env.CLIENT_IP_HEADER ?? 'auto')

type SourceName = Header | 'socket'

/**
 * For measuring which header carries the visitor behind the frontend's rewrite: a hash (salted, never
 * the address) of what each candidate holds, `null` when absent and "invalid" when present but not an
 * IP address. Compare two networks: the right header differs between them.
 */
export function describeClientIpSources(req: RequestLike): Record<SourceName, string | null> {
  const describe = (candidate: string | undefined, present: boolean): string | null => {
    if (!present) return null
    return candidate === undefined ? 'invalid' : hashIp(candidate)
  }
  const header = (name: Header): string | null => {
    const raw = req.get(name)?.trim()
    return describe(fromHeader(req, name), raw !== undefined && raw !== '')
  }
  const socketAddress = req.socket.remoteAddress
  return {
    'x-real-ip': header('x-real-ip'),
    'x-forwarded-for': header('x-forwarded-for'),
    'x-vercel-forwarded-for': header('x-vercel-forwarded-for'),
    socket: describe(fromSocket(req), socketAddress !== undefined && socketAddress !== ''),
  }
}
