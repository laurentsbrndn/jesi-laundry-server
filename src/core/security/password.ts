import { hash, verify } from '@node-rs/argon2'

// OWASP argon2id baseline: 19 MiB memory, 2 iterations, 1 lane.
const ARGON2_OPTIONS = { memoryCost: 19_456, timeCost: 2, parallelism: 1 } as const

/** Hashes a password with argon2id (the default algorithm of @node-rs/argon2). */
export function hashPassword(password: string): Promise<string> {
  return hash(password, ARGON2_OPTIONS)
}

/** True only for a matching password. A malformed hash or any verify error counts as a mismatch. */
export async function verifyPassword(passwordHash: string, password: string): Promise<boolean> {
  try {
    return await verify(passwordHash, password)
  } catch {
    return false
  }
}

let dummyHash: Promise<string> | undefined

/**
 * A real argon2id hash of a throwaway secret. Logins for unknown or inactive accounts verify against
 * it, so every failed login costs the same argon2 work and takes the same time.
 */
export function getDummyPasswordHash(): Promise<string> {
  dummyHash ??= hashPassword(`dummy-${crypto.randomUUID()}`)
  return dummyHash
}

/**
 * Starts computing the dummy hash now. It is created on first use otherwise, so the first failed
 * login for an unknown account on a fresh serverless instance would take one extra argon2 hash and
 * give away that the account does not exist. A failure clears the cache so a later call retries.
 */
export function warmDummyPasswordHash(): void {
  getDummyPasswordHash().catch(() => {
    dummyHash = undefined
  })
}
