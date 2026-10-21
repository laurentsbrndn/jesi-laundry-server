import { describe, expect, it, vi } from 'vitest'
import type { DbTransaction } from '../../core/db/transaction.js'
import { auditLogsQuery } from './audit.schema.js'
import type { AuditLogRow } from './audit.repository.js'
import { createAuditService } from './audit.service.js'

const row: AuditLogRow = {
  id: 'log-1',
  action: 'UPDATE',
  entityType: 'admin_user',
  entityId: 'u1',
  metadata: { fields: ['name'] },
  createdAt: new Date('2026-10-21T03:00:00.000Z'),
  adminUser: { id: 'a1', name: 'Owner', email: 'owner@example.id' },
}

function setup() {
  const create = vi.fn().mockResolvedValue(undefined)
  const findPage = vi
    .fn()
    .mockResolvedValue({ items: [row, { ...row, id: 'log-2', adminUser: null }], total: 2 })
  const service = createAuditService({ create, findPage })
  return { service, create, findPage }
}

describe('audit service', () => {
  it('passes the entry and the transaction on to the repository', async () => {
    const { service, create } = setup()
    const tx = {} as DbTransaction
    const entry = {
      adminUserId: 'a1',
      action: 'LOGIN' as const,
      entityType: 'admin_session',
      ipHash: 'h'.repeat(64),
    }

    await service.record(entry, tx)

    expect(create).toHaveBeenCalledWith(entry, tx)
  })

  it('lists with skip and take and never exposes ipHash', async () => {
    const { service, findPage } = setup()

    const { items, total } = await service.list({ page: 2, pageSize: 25, entityType: 'admin_user' })

    expect(findPage).toHaveBeenCalledWith({ entityType: 'admin_user', skip: 25, take: 25 })
    expect(total).toBe(2)
    expect(items[0]).toEqual({
      id: 'log-1',
      action: 'UPDATE',
      entityType: 'admin_user',
      entityId: 'u1',
      metadata: { fields: ['name'] },
      createdAt: '2026-10-21T03:00:00.000Z',
      adminUser: { id: 'a1', name: 'Owner', email: 'owner@example.id' },
    })
    expect(items[1]?.adminUser).toBeNull()
    expect(JSON.stringify(items)).not.toContain('ipHash')
  })
})

describe('audit logs query', () => {
  it('parses filters and dates', () => {
    const parsed = auditLogsQuery.parse({
      entityType: 'admin_user',
      adminUserId: '0192f3a4-5b6c-7d8e-9f01-23456789abcd',
      from: '2026-10-01T00:00:00Z',
      to: '2026-10-31T00:00:00Z',
    })

    expect(parsed.from).toEqual(new Date('2026-10-01T00:00:00Z'))
    expect(parsed.page).toBe(1)
    expect(parsed.pageSize).toBe(20)
  })

  it.each([
    ['an inverted range', { from: '2026-11-01T00:00:00Z', to: '2026-10-01T00:00:00Z' }],
    ['a non-UUID admin id', { adminUserId: 'abc' }],
    ['a bad date', { from: 'yesterday' }],
    ['an oversized page', { pageSize: '101' }],
    ['an empty entity type', { entityType: '' }],
  ])('rejects %s', (_case, query) => {
    expect(auditLogsQuery.safeParse(query).success).toBe(false)
  })
})
