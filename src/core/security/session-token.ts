import { randomBytes } from 'node:crypto'
import { sha256Hex } from './hash.js'

/** 32 random bytes as base64url (43 characters). Only its hash is stored. */
export function generateSessionToken(): string {
  return randomBytes(32).toString('base64url')
}

export function hashSessionToken(token: string): string {
  return sha256Hex(token)
}
