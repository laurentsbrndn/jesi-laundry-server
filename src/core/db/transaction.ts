import type { Prisma } from '../../generated/prisma/client.js'
import { prisma } from './prisma.js'

/** A handle to an open database transaction. Services pass it on to repositories and the audit log. */
export type DbTransaction = Prisma.TransactionClient

// Neon computes can be cold, so the transaction may wait a while for a connection.
const TRANSACTION_OPTIONS = { maxWait: 10_000, timeout: 15_000 } as const

/**
 * Runs `work` in one database transaction: everything commits together or not at all. Hash passwords
 * and do other slow work before calling this, not inside it.
 */
export function runInTransaction<T>(work: (tx: DbTransaction) => Promise<T>): Promise<T> {
  return prisma.$transaction(work, TRANSACTION_OPTIONS)
}

export type TransactionRunner = typeof runInTransaction
