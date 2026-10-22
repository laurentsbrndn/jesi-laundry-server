import type { Logger } from 'pino'
import type { TransactionRunner } from '../../core/db/transaction.js'
import type { AuditService } from '../audit/index.js'
import type { MaintenanceRepository } from './maintenance.repository.js'

const DAY_MS = 24 * 60 * 60 * 1000

export interface CleanupResult {
  expiredSessions: number
  expiredRateLimits: number
  spamInquiries: number
  closedInquiries: number
}

interface MaintenanceServiceDeps {
  repository: MaintenanceRepository
  audit: Pick<AuditService, 'record'>
  transaction: TransactionRunner
  retention: { spamDays: number; closedDays: number }
  logger: Pick<Logger, 'info'>
  /** Injected so tests control "now". */
  clock?: () => Date
}

export function createMaintenanceService({
  repository,
  audit,
  transaction,
  retention,
  logger,
  clock = () => new Date(),
}: MaintenanceServiceDeps) {
  return {
    /**
     * Deletes expired sessions and rate-limit counters, and inquiries past retention (UU PDP). Retention counts from the last
     * change (`updatedAt`): an untouched row is as old as its creation, and a row an admin has just
     * closed or marked as spam is never deleted at once. The deletes and the audit row (written only
     * when something was deleted, with counts and no personal data) commit together.
     */
    async cleanup(): Promise<CleanupResult> {
      const now = clock()
      const result = await transaction(async (tx) => {
        const counts: CleanupResult = {
          expiredSessions: await repository.deleteExpiredSessions(now, tx),
          expiredRateLimits: await repository.deleteExpiredRateLimits(now, tx),
          spamInquiries: await repository.deleteInquiriesUnchangedSince(
            'SPAM',
            new Date(now.getTime() - retention.spamDays * DAY_MS),
            tx,
          ),
          closedInquiries: await repository.deleteInquiriesUnchangedSince(
            'CLOSED',
            new Date(now.getTime() - retention.closedDays * DAY_MS),
            tx,
          ),
        }
        // Expired rate-limit counters are routine housekeeping and never worth an audit row alone.
        if (counts.expiredSessions + counts.spamInquiries + counts.closedInquiries > 0) {
          await audit.record(
            {
              adminUserId: null,
              action: 'DELETE',
              entityType: 'maintenance',
              metadata: { source: 'cron', ...counts },
            },
            tx,
          )
        }
        return counts
      })
      logger.info(result, 'Cleanup finished')
      return result
    },
  }
}

export type MaintenanceService = ReturnType<typeof createMaintenanceService>
