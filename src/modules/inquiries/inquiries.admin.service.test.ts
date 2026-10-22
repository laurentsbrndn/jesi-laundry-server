import { describe, expect, it, vi } from 'vitest'
import type { DbTransaction, TransactionRunner } from '../../core/db/transaction.js'
import { NotFoundError } from '../../core/errors/app-error.js'
import type { InquiriesAdminRepository, InquiryAdminRow } from './inquiries.admin.repository.js'
import { createInquiriesAdminService } from './inquiries.admin.service.js'

const TX = { marker: 'tx' } as unknown as DbTransaction
const ACTOR = { id: 'editor-1', ipHash: 'h'.repeat(64) }
const NOW = new Date('2026-10-21T03:00:00.000Z')
const uuid = (n: number) => `0192f3a4-5b6c-7d8e-9f01-${String(n).padStart(12, '0')}`

function inquiry(overrides: Partial<InquiryAdminRow> = {}): InquiryAdminRow {
  return {
    id: uuid(1),
    type: 'GENERAL',
    status: 'NEW',
    name: 'Sari Dewi',
    phone: '+6281234567890',
    email: null,
    message: 'Berapa harga cuci selimut?',
    pickupAddress: null,
    preferredPickupAt: null,
    adminNote: null,
    notifiedAt: null,
    createdAt: NOW,
    updatedAt: NOW,
    service: null,
    outlet: null,
    handledBy: null,
    ...overrides,
  }
}

function setup(rows: InquiryAdminRow[] = [inquiry()]) {
  const byId = new Map(rows.map((row) => [row.id, row]))
  const repository = {
    findPage: vi.fn().mockResolvedValue({ items: rows, total: rows.length }),
    find: vi.fn((id: string) => Promise.resolve(byId.get(id) ?? null)),
    update: vi.fn((id: string, data: Record<string, unknown>) =>
      Promise.resolve({ ...(byId.get(id) as InquiryAdminRow), ...data }),
    ),
    delete: vi.fn().mockResolvedValue(undefined),
  }
  const record = vi.fn().mockResolvedValue(undefined)
  const transaction: TransactionRunner = (work) => work(TX)
  const subject = createInquiriesAdminService({
    repository: repository as unknown as InquiriesAdminRepository,
    audit: { record },
    transaction,
  })
  return { subject, repository, record }
}

describe('list', () => {
  it('passes the filters and the page to the repository and maps the rows', async () => {
    const { subject, repository } = setup()

    const result = await subject.list({
      page: 2,
      pageSize: 10,
      status: 'NEW',
      type: 'COMPLAINT',
      from: NOW,
      q: 'sari',
    })

    expect(repository.findPage).toHaveBeenCalledWith({
      status: 'NEW',
      type: 'COMPLAINT',
      from: NOW,
      q: 'sari',
      skip: 10,
      take: 10,
    })
    expect(result.total).toBe(1)
    expect(result.items[0]?.createdAt).toBe(NOW.toISOString())
  })

  it.each([
    ['0812-3456-7890', '+6281234567890'],
    ['+62 812 3456 7890', '+6281234567890'],
    ['0812', '812'],
  ])('also searches the phone for %s', async (q, fragment) => {
    const { subject, repository } = setup()

    await subject.list({ page: 1, pageSize: 20, q })

    expect(repository.findPage).toHaveBeenCalledWith(
      expect.objectContaining({ q, phoneFragment: fragment }),
    )
  })

  it('does not add a phone term for ordinary text', async () => {
    const { subject, repository } = setup()

    await subject.list({ page: 1, pageSize: 20, q: 'selimut' })

    const filter = repository.findPage.mock.calls[0]?.[0] as Record<string, unknown>
    expect('phoneFragment' in filter).toBe(false)
  })
})

describe('get', () => {
  it('returns the inquiry and never the hashed IP or user agent', async () => {
    const { subject } = setup([inquiry({ handledBy: { id: uuid(9), name: 'Rina' } })])

    const dto = await subject.get(uuid(1))

    expect(dto.handledBy).toEqual({ id: uuid(9), name: 'Rina' })
    expect(Object.keys(dto)).not.toContain('ipHash')
    expect(Object.keys(dto)).not.toContain('userAgent')
    await expect(subject.get(uuid(99))).rejects.toBeInstanceOf(NotFoundError)
  })
})

describe('update', () => {
  it('changes the status, makes the actor the handler, and audits the move without personal data', async () => {
    const { subject, repository, record } = setup()

    await subject.update(ACTOR, uuid(1), { status: 'CONTACTED' })

    expect(repository.update).toHaveBeenCalledWith(
      uuid(1),
      { status: 'CONTACTED', handledById: 'editor-1' },
      TX,
    )
    expect(record).toHaveBeenCalledWith(
      {
        adminUserId: 'editor-1',
        action: 'UPDATE',
        entityType: 'inquiry',
        entityId: uuid(1),
        metadata: { fields: ['status'], statusFrom: 'NEW', statusTo: 'CONTACTED' },
        ipHash: ACTOR.ipHash,
      },
      TX,
    )
  })

  it('audits a note change by field name only', async () => {
    const { subject, record } = setup()

    await subject.update(ACTOR, uuid(1), { adminNote: 'Pelanggan minta dihubungi sore' })

    const entry = record.mock.calls[0]?.[0] as { metadata: unknown }
    expect(entry.metadata).toEqual({ fields: ['adminNote'] })
    expect(JSON.stringify(record.mock.calls)).not.toContain('sore')
    expect(JSON.stringify(record.mock.calls)).not.toContain('Sari')
  })

  it('records both fields when both change, and allows clearing the note', async () => {
    const { subject, repository, record } = setup([inquiry({ adminNote: 'Lama' })])

    await subject.update(ACTOR, uuid(1), { status: 'SPAM', adminNote: null })

    expect(repository.update).toHaveBeenCalledWith(
      uuid(1),
      { status: 'SPAM', adminNote: null, handledById: 'editor-1' },
      TX,
    )
    const entry = record.mock.calls[0]?.[0] as { metadata: unknown }
    expect(entry.metadata).toEqual({
      fields: ['status', 'adminNote'],
      statusFrom: 'NEW',
      statusTo: 'SPAM',
    })
  })

  it('lets a status go back to NEW', async () => {
    const { subject, repository } = setup([inquiry({ status: 'CLOSED' })])

    await subject.update(ACTOR, uuid(1), { status: 'NEW' })

    expect(repository.update).toHaveBeenCalledWith(
      uuid(1),
      { status: 'NEW', handledById: 'editor-1' },
      TX,
    )
  })

  it('writes nothing, and keeps the handler, when nothing changes', async () => {
    const { subject, repository, record } = setup([
      inquiry({
        status: 'CONTACTED',
        adminNote: 'Catatan',
        handledBy: { id: uuid(9), name: 'Rina' },
      }),
    ])

    const dto = await subject.update(ACTOR, uuid(1), { status: 'CONTACTED', adminNote: 'Catatan' })

    expect(repository.update).not.toHaveBeenCalled()
    expect(record).not.toHaveBeenCalled()
    expect(dto.handledBy).toEqual({ id: uuid(9), name: 'Rina' })
  })

  it('treats clearing an empty note as no change, and answers 404 for a missing inquiry', async () => {
    const { subject, repository } = setup()

    await subject.update(ACTOR, uuid(1), { adminNote: null })
    expect(repository.update).not.toHaveBeenCalled()
    await expect(subject.update(ACTOR, uuid(99), { status: 'CLOSED' })).rejects.toBeInstanceOf(
      NotFoundError,
    )
  })
})

describe('remove', () => {
  it('deletes the inquiry and audits the status only', async () => {
    const { subject, repository, record } = setup([inquiry({ status: 'SPAM' })])

    await subject.remove(ACTOR, uuid(1))

    expect(repository.delete).toHaveBeenCalledWith(uuid(1), TX)
    expect(record).toHaveBeenCalledWith(
      {
        adminUserId: 'editor-1',
        action: 'DELETE',
        entityType: 'inquiry',
        entityId: uuid(1),
        metadata: { status: 'SPAM' },
        ipHash: ACTOR.ipHash,
      },
      TX,
    )
    expect(JSON.stringify(record.mock.calls)).not.toContain('+6281234567890')
  })

  it('answers 404 for a missing inquiry without writing', async () => {
    const { subject, repository, record } = setup()

    await expect(subject.remove(ACTOR, uuid(99))).rejects.toBeInstanceOf(NotFoundError)
    expect(repository.delete).not.toHaveBeenCalled()
    expect(record).not.toHaveBeenCalled()
  })
})
