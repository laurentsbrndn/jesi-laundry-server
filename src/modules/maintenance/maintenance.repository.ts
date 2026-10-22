import type { DbTransaction } from '../../core/db/transaction.js'

type MaintenanceDb = Pick<DbTransaction, 'adminSession' | 'inquiry'>

export function createMaintenanceRepository() {
  return {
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
