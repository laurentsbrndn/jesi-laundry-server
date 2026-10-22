import { describe, expect, it, vi } from 'vitest'
import type { DbTransaction, TransactionRunner } from '../../core/db/transaction.js'
import { createMaintenanceService } from './maintenance.service.js'

const TX = { marker: 'tx' } as unknown as DbTransaction
const NOW = new Date('2026-12-31T12:00:00.000Z')
const DAY = 24 * 60 * 60 * 1000

function setup(
  counts: { sessions?: number; spam?: number; closed?: number; rateLimits?: number } = {},
) {
  const repository = {
    deleteExpiredSessions: vi.fn((_now: Date, _tx: DbTransaction) =>
      Promise.resolve(counts.sessions ?? 0),
    ),
    deleteExpiredRateLimits: vi.fn((_now: Date, _tx: DbTransaction) =>
      Promise.resolve(counts.rateLimits ?? 0),
    ),
    deleteInquiriesUnchangedSince: vi.fn(
      (status: 'SPAM' | 'CLOSED', _cutoff: Date, _tx: DbTransaction) =>
        Promise.resolve(status === 'SPAM' ? (counts.spam ?? 0) : (counts.closed ?? 0)),
    ),
  }
  const record = vi.fn().mockResolvedValue(undefined)
  const info = vi.fn()
  const transaction: TransactionRunner = (work) => work(TX)
  const subject = createMaintenanceService({
    repository,
    audit: { record },
    transaction,
    retention: { spamDays: 30, closedDays: 365 },
    logger: { info },
    clock: () => NOW,
  })
  return { subject, repository, record, info }
}

describe('cleanup', () => {
  it('deletes sessions that expired before now, and inquiries unchanged since the retention cutoffs', async () => {
    const { subject, repository } = setup()

    await subject.cleanup()

    expect(repository.deleteExpiredSessions).toHaveBeenCalledWith(NOW, TX)
    expect(repository.deleteExpiredRateLimits).toHaveBeenCalledWith(NOW, TX)
    expect(repository.deleteInquiriesUnchangedSince).toHaveBeenCalledWith(
      'SPAM',
      new Date(NOW.getTime() - 30 * DAY),
      TX,
    )
    expect(repository.deleteInquiriesUnchangedSince).toHaveBeenCalledWith(
      'CLOSED',
      new Date(NOW.getTime() - 365 * DAY),
      TX,
    )
  })

  it('returns the counts, logs them, and records one audit row without an author or personal data', async () => {
    const { subject, record, info } = setup({ sessions: 3, spam: 2, closed: 1, rateLimits: 7 })

    const result = await subject.cleanup()

    expect(result).toEqual({
      expiredSessions: 3,
      expiredRateLimits: 7,
      spamInquiries: 2,
      closedInquiries: 1,
    })
    expect(info).toHaveBeenCalledWith(result, 'Cleanup finished')
    expect(record).toHaveBeenCalledTimes(1)
    expect(record).toHaveBeenCalledWith(
      {
        adminUserId: null,
        action: 'DELETE',
        entityType: 'maintenance',
        metadata: {
          source: 'cron',
          expiredSessions: 3,
          expiredRateLimits: 7,
          spamInquiries: 2,
          closedInquiries: 1,
        },
      },
      TX,
    )
  })

  it('records no audit row when nothing was deleted', async () => {
    const { subject, record, info } = setup()

    const result = await subject.cleanup()

    expect(result).toEqual({
      expiredSessions: 0,
      expiredRateLimits: 0,
      spamInquiries: 0,
      closedInquiries: 0,
    })
    expect(record).not.toHaveBeenCalled()
    expect(info).toHaveBeenCalledOnce()
  })

  it('records no audit row when only rate-limit counters were deleted', async () => {
    const { subject, record } = setup({ rateLimits: 500 })

    await subject.cleanup()

    expect(record).not.toHaveBeenCalled()
  })

  it('audits when only one kind of row was deleted', async () => {
    const { subject, record } = setup({ closed: 4 })

    await subject.cleanup()

    expect(record).toHaveBeenCalledTimes(1)
  })

  it('does not hide a failure of the audit write (the deletes roll back with it)', async () => {
    const { subject, record, info } = setup({ spam: 1 })
    record.mockRejectedValueOnce(new Error('audit down'))

    await expect(subject.cleanup()).rejects.toThrowError('audit down')
    expect(info).not.toHaveBeenCalled()
  })
})
