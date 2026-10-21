export interface RateLimitResult {
  allowed: boolean
  remaining: number
  /** Epoch milliseconds when the caller may try again. */
  resetAt: number
}

export interface RateLimiter {
  limit(key: string): Promise<RateLimitResult>
}
