import type { Logger } from 'pino'

export const TURNSTILE_VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify'

export interface TurnstileVerifier {
  /** True only when Cloudflare confirms the token. Never throws. */
  verify(input: { token: string; ip: string }): Promise<boolean>
}

interface TurnstileOptions {
  secret: string
  logger: Logger
  fetch?: typeof fetch
  timeoutMs?: number
}

interface SiteverifyResponse {
  success?: boolean
  'error-codes'?: string[]
}

/** Server-side Turnstile check (tokens are single use and valid for 5 minutes). */
export function createTurnstileVerifier({
  secret,
  logger,
  fetch: fetchImpl = fetch,
  timeoutMs = 5000,
}: TurnstileOptions): TurnstileVerifier {
  return {
    async verify({ token, ip }) {
      if (token === '') return false
      try {
        const response = await fetchImpl(TURNSTILE_VERIFY_URL, {
          method: 'POST',
          body: new URLSearchParams({ secret, response: token, remoteip: ip }),
          signal: AbortSignal.timeout(timeoutMs),
        })
        if (!response.ok) {
          logger.warn({ status: response.status }, 'Turnstile siteverify returned an error status')
          return false
        }
        const result = (await response.json()) as SiteverifyResponse
        if (result.success !== true) {
          logger.info({ errorCodes: result['error-codes'] }, 'Turnstile token rejected')
          return false
        }
        return true
      } catch (error) {
        // Network failure, timeout, or malformed JSON: fail closed.
        logger.warn({ err: error }, 'Turnstile verification failed')
        return false
      }
    },
  }
}

/** Used only when TURNSTILE_ENABLED=false (never allowed in production by env.ts). */
export function createDisabledTurnstileVerifier(): TurnstileVerifier {
  return { verify: () => Promise.resolve(true) }
}
