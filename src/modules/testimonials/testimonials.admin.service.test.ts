import { describe, expect, it, vi } from 'vitest'
import type { DbTransaction, TransactionRunner } from '../../core/db/transaction.js'
import { NotFoundError, ValidationError } from '../../core/errors/app-error.js'
import type {
  TestimonialAdminRow,
  TestimonialsAdminRepository,
} from './testimonials.admin.repository.js'
import { createTestimonialsAdminService } from './testimonials.admin.service.js'

const TX = { marker: 'tx' } as unknown as DbTransaction
const ACTOR = { id: 'editor-1', ipHash: 'h'.repeat(64) }
const NOW = new Date('2026-10-21T03:00:00.000Z')
const uuid = (n: number) => `0192f3a4-5b6c-7d8e-9f01-${String(n).padStart(12, '0')}`

function testimonial(overrides: Partial<TestimonialAdminRow> = {}): TestimonialAdminRow {
  return {
    id: uuid(1),
    customerName: 'Sari Dewi',
    rating: 5,
    translations: [{ locale: 'id', customerLabel: null, content: 'Bersih dan wangi.' }],
    avatarId: null,
    serviceId: null,
    status: 'APPROVED',
    isFeatured: false,
    sortOrder: 1,
    createdAt: NOW,
    updatedAt: NOW,
    avatar: null,
    service: null,
    ...overrides,
  }
}

function setup(rows: TestimonialAdminRow[] = [testimonial()], services: string[] = [uuid(50)]) {
  const byId = new Map(rows.map((row) => [row.id, row]))
  const repository = {
    findPage: vi.fn().mockResolvedValue({ items: rows, total: rows.length }),
    find: vi.fn((id: string) => Promise.resolve(byId.get(id) ?? null)),
    serviceExists: vi.fn((id: string) => Promise.resolve(services.includes(id))),
    nextSortOrder: vi.fn().mockResolvedValue(6),
    create: vi.fn((data: { status: 'PENDING' | 'APPROVED' | 'REJECTED' }) =>
      Promise.resolve(testimonial({ id: uuid(2), status: data.status })),
    ),
    update: vi.fn((id: string, data: Partial<TestimonialAdminRow>, _translations?: unknown) =>
      Promise.resolve({ ...(byId.get(id) as TestimonialAdminRow), ...data }),
    ),
    deleteTranslation: vi.fn().mockResolvedValue(1),
    delete: vi.fn().mockResolvedValue(undefined),
    findExistingIds: vi.fn((ids: readonly string[]) =>
      Promise.resolve(ids.filter((id) => byId.has(id))),
    ),
    setSortOrder: vi.fn((_id: string, _order: number) => Promise.resolve()),
  }
  const record = vi.fn().mockResolvedValue(undefined)
  const assertMediaExists = vi.fn().mockResolvedValue(undefined)
  const transaction: TransactionRunner = (work) => work(TX)
  const subject = createTestimonialsAdminService({
    repository: repository as unknown as TestimonialsAdminRepository,
    audit: { record },
    transaction,
    assertMediaExists,
  })
  return { subject, repository, record, assertMediaExists }
}

const input = {
  customerName: 'Budi',
  rating: 4,
  translations: { id: { content: 'Rapi.' } },
  isFeatured: false,
  status: 'APPROVED' as const,
}

describe('create', () => {
  it('appends at the end, checks media, and audits field names only', async () => {
    const { subject, repository, record, assertMediaExists } = setup()

    await subject.create(ACTOR, { ...input, avatarId: uuid(77), serviceId: uuid(50) })

    expect(assertMediaExists).toHaveBeenCalledWith({ avatarId: uuid(77) })
    expect(repository.create).toHaveBeenCalledWith(
      expect.objectContaining({ sortOrder: 6, status: 'APPROVED', serviceId: uuid(50) }),
      TX,
    )
    const entry = record.mock.calls[0]?.[0] as { metadata: unknown }
    expect(JSON.stringify(entry.metadata)).not.toContain('Rapi')
  })

  it('answers 400 on serviceId for a missing service and writes nothing', async () => {
    const { subject, repository } = setup()

    const error = await subject
      .create(ACTOR, { ...input, serviceId: uuid(99) })
      .catch((e: unknown) => e)

    expect(error).toBeInstanceOf(ValidationError)
    expect(JSON.stringify((error as ValidationError).details)).toContain('body.serviceId')
    expect(repository.create).not.toHaveBeenCalled()
  })
})

describe('translations', () => {
  it('audits which languages were written, never the texts', async () => {
    const { subject, repository, record } = setup()
    const translations = { en: { content: 'Very clean.' } }

    await subject.update(ACTOR, uuid(1), { translations })

    expect(repository.update).toHaveBeenCalledWith(uuid(1), {}, translations, TX)
    const entry = record.mock.calls[0]?.[0] as { metadata: unknown }
    expect(entry.metadata).toEqual({ fields: [], locales: ['en'] })
  })

  it('removes one language, but never the default one', async () => {
    const { subject, repository } = setup()

    await subject.removeTranslation(ACTOR, uuid(1), 'en')
    expect(repository.deleteTranslation).toHaveBeenCalledWith(uuid(1), 'en', TX)
    await expect(subject.removeTranslation(ACTOR, uuid(1), 'id')).rejects.toBeInstanceOf(
      ValidationError,
    )
  })

  it('answers 404 for a missing testimonial or language', async () => {
    const { subject, repository } = setup()
    repository.deleteTranslation.mockResolvedValueOnce(0)

    await expect(subject.removeTranslation(ACTOR, uuid(99), 'en')).rejects.toBeInstanceOf(
      NotFoundError,
    )
    await expect(subject.removeTranslation(ACTOR, uuid(1), 'en')).rejects.toBeInstanceOf(
      NotFoundError,
    )
  })
})

describe('update', () => {
  it('answers 404 and validates the service when it is sent', async () => {
    const { subject } = setup()

    await expect(subject.update(ACTOR, uuid(99), { rating: 3 })).rejects.toBeInstanceOf(
      NotFoundError,
    )
    await expect(subject.update(ACTOR, uuid(1), { serviceId: uuid(99) })).rejects.toBeInstanceOf(
      ValidationError,
    )
    await expect(subject.update(ACTOR, uuid(1), { serviceId: null })).resolves.toBeDefined()
  })
})

describe('status', () => {
  it('changes the status with an audit row naming the field only', async () => {
    const { subject, repository, record } = setup()

    const result = await subject.updateStatus(ACTOR, uuid(1), 'REJECTED')

    expect(repository.update).toHaveBeenCalledWith(uuid(1), { status: 'REJECTED' }, undefined, TX)
    expect(result.status).toBe('REJECTED')
    expect(record).toHaveBeenCalledWith(
      expect.objectContaining({ metadata: { fields: ['status'] } }),
      TX,
    )
  })

  it('does nothing (and writes no audit row) when the status is already that value', async () => {
    const { subject, repository, record } = setup()

    await subject.updateStatus(ACTOR, uuid(1), 'APPROVED')

    expect(repository.update).not.toHaveBeenCalled()
    expect(record).not.toHaveBeenCalled()
    await expect(subject.updateStatus(ACTOR, uuid(99), 'PENDING')).rejects.toBeInstanceOf(
      NotFoundError,
    )
  })
})

describe('delete and reorder', () => {
  it('deletes with an audit row', async () => {
    const { subject, repository, record } = setup()

    await subject.remove(ACTOR, uuid(1))

    expect(repository.delete).toHaveBeenCalledWith(uuid(1), TX)
    expect(record).toHaveBeenCalledWith(expect.objectContaining({ action: 'DELETE' }), TX)
    await expect(subject.remove(ACTOR, uuid(99))).rejects.toBeInstanceOf(NotFoundError)
  })

  it('reorders 1..n and refuses unknown ids without writing', async () => {
    const { subject, repository } = setup([testimonial(), testimonial({ id: uuid(3) })])

    await subject.reorder(ACTOR, [uuid(3), uuid(1)])
    expect(repository.setSortOrder.mock.calls).toEqual([
      [uuid(3), 1, TX],
      [uuid(1), 2, TX],
    ])
    repository.setSortOrder.mockClear()
    await expect(subject.reorder(ACTOR, [uuid(99)])).rejects.toBeInstanceOf(ValidationError)
    expect(repository.setSortOrder).not.toHaveBeenCalled()
  })
})
