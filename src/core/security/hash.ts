import { createHash } from 'node:crypto'
import { env } from '../../config/env.js'

export function sha256Hex(value: string): string {
  return createHash('sha256').update(value).digest('hex')
}

/** sha256(ip + IP_HASH_SALT): the raw IP is never stored or used as a key (spec §7). */
export function hashIp(ip: string): string {
  return sha256Hex(ip + env.IP_HASH_SALT)
}
