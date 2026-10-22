import type { DbTransaction } from '../../core/db/transaction.js'

type MaintenanceDb = Pick<DbTransaction, 'adminSession' | 'inquiry' | 'rateLimitCounter'>

/** Most rate-limit rows one run deletes, so a backlog never makes the cron transaction too long. */
export const RATE_LIMIT_CLEANUP_BATCH = 10_000

export function createMaintenanceRepository() {
  return {
    /**
     * Counters whose window has ended, at most RATE_LIMIT_CLEANUP_BATCH per run (the next run takes
     * the rest). Two queries because `deleteMany` has no limit.
     */
    async deleteExpiredRateLimits(now: Date, tx: MaintenanceDb): Promise<number> {
      const expired = await tx.rateLimitCounter.findMany({
        where: { expiresAt: { lt: now } },
        select: { key: true },
        take: RATE_LIMIT_CLEANUP_BATCH,
      })
      if (expired.length === 0) return 0
      const result = await tx.rateLimitCounter.deleteMany({
        where: { key: { in: expired.map((row) => row.key) } },
      })
      return result.count
    },

    async deleteExpiredSessions(now: Date, tx: MaintenanceDb): Promise<number> {
      const result = await tx.adminSession.deleteMany({ where: { expiresAt: { lt: now } } })
      return result.count
    },

    /** Inquiries in `status` that have not changed since `cutoff`. */
    async deleteInquiriesUnchangedSince(
      status: 'SPAM' | 'CLOSED',
      cutoff: Date,
      tx: MaintenanceDb,
    ): Promise<number> {
      const result = await tx.inquiry.deleteMany({ where: { status, updatedAt: { lt: cutoff } } })
      return result.count
    },
  }
}

export type MaintenanceRepository = ReturnType<typeof createMaintenanceRepository>
