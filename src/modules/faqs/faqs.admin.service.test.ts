import { describe, expect, it, vi } from 'vitest'
import type { DbTransaction, TransactionRunner } from '../../core/db/transaction.js'
import { NotFoundError, ValidationError } from '../../core/errors/app-error.js'
import type { FaqAdminRow, FaqsAdminRepository } from './faqs.admin.repository.js'
import { createFaqsAdminService } from './faqs.admin.service.js'

const TX = { marker: 'tx' } as unknown as DbTransaction
const ACTOR = { id: 'editor-1', ipHash: 'h'.repeat(64) }
const NOW = new Date('2026-10-21T03:00:00.000Z')
const uuid = (n: number) => `0192f3a4-5b6c-7d8e-9f01-${String(n).padStart(12, '0')}`

function faq(overrides: Partial<FaqAdminRow> = {}): FaqAdminRow {
  return {
    id: uuid(1),
    translations: [{ locale: 'id', question: 'Apakah ada antar-jemput?', answer: 'Ya, gratis.' }],
    isPublished: true,
    sortOrder: 1,
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  }
}

function setup(rows: FaqAdminRow[] = [faq()]) {
  const byId = new Map(rows.map((row) => [row.id, row]))
  const repository = {
    findPage: vi.fn().mockResolvedValue({ items: rows, total: rows.length }),
    find: vi.fn((id: string) => Promise.resolve(byId.get(id) ?? null)),
    nextSortOrder: vi.fn().mockResolvedValue(8),
    create: vi.fn((data: { isPublished: boolean; sortOrder: number }) =>
      Promise.resolve(
        faq({ id: uuid(2), isPublished: data.isPublished, sortOrder: data.sortOrder }),
      ),
    ),
    update: vi.fn((id: string, data: Partial<FaqAdminRow>, _translations?: unknown) =>
      Promise.resolve({ ...(byId.get(id) as FaqAdminRow), ...data }),
    ),
    deleteTranslation: vi.fn().mockResolvedValue(1),
    delete: vi.fn().mockResolvedValue(undefined),
    findExistingIds: vi.fn((ids: readonly string[]) =>
      Promise.resolve(ids.filter((id) => byId.has(id))),
    ),
    setSortOrder: vi.fn((_id: string, _order: number) => Promise.resolve()),
  }
  const record = vi.fn().mockResolvedValue(undefined)
  const transaction: TransactionRunner = (work) => work(TX)
  const subject = createFaqsAdminService({
    repository: repository as unknown as FaqsAdminRepository,
    audit: { record },
    transaction,
  })
  return { subject, repository, record }
}

describe('faqs admin service', () => {
  it('writes all sent languages with the update in one transaction and audits the languages', async () => {
    const { subject, repository, record } = setup()
    const translations = { en: { question: 'Are you open?', answer: 'Yes' } }

    await subject.update(ACTOR, uuid(1), { translations })

    expect(repository.update).toHaveBeenCalledWith(uuid(1), {}, translations, TX)
    const entry = record.mock.calls[0]?.[0] as { metadata: unknown }
    expect(entry.metadata).toEqual({ fields: [], locales: ['en'] })
    expect(JSON.stringify(record.mock.calls)).not.toContain('Are you open')
  })

  it('rolls back everything when the audit write fails', async () => {
    const { subject, record } = setup()
    record.mockRejectedValueOnce(new Error('audit down'))

    await expect(
      subject.update(ACTOR, uuid(1), {
        translations: { en: { question: 'Open?', answer: 'Yes' } },
      }),
    ).rejects.toThrowError('audit down')
  })

  describe('removeTranslation', () => {
    it('deletes one language and audits it', async () => {
      const { subject, repository, record } = setup()

      await subject.removeTranslation(ACTOR, uuid(1), 'en')

      expect(repository.deleteTranslation).toHaveBeenCalledWith(uuid(1), 'en', TX)
      const entry = record.mock.calls[0]?.[0] as { metadata: unknown }
      expect(entry.metadata).toEqual({ fields: ['translations'], removedLocale: 'en' })
    })

    it('refuses the default language with 400 before touching anything', async () => {
      const { subject, repository } = setup()

      await expect(subject.removeTranslation(ACTOR, uuid(1), 'id')).rejects.toBeInstanceOf(
        ValidationError,
      )
      expect(repository.deleteTranslation).not.toHaveBeenCalled()
    })

    it('answers 404 for a missing FAQ or a language without translation', async () => {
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

  it('creates last in the order and audits field names, not text', async () => {
    const { subject, repository, record } = setup()

    await subject.create(ACTOR, {
      translations: { id: { question: 'Jam buka?', answer: 'Rahasia 08.00' } },
      isPublished: true,
    })

    expect(repository.create).toHaveBeenCalledWith(expect.objectContaining({ sortOrder: 8 }), TX)
    const entry = record.mock.calls[0]?.[0] as { metadata: unknown }
    expect(entry.metadata).toEqual({ fields: ['translations', 'isPublished'], locales: ['id'] })
    expect(JSON.stringify(record.mock.calls)).not.toContain('Rahasia')
  })

  it('updates only the sent fields, and answers 404 for a missing FAQ', async () => {
    const { subject, repository } = setup()

    await subject.update(ACTOR, uuid(1), { isPublished: false })
    expect(repository.update).toHaveBeenCalledWith(uuid(1), { isPublished: false }, undefined, TX)
    await expect(subject.update(ACTOR, uuid(99), { isPublished: true })).rejects.toBeInstanceOf(
      NotFoundError,
    )
    await expect(subject.get(uuid(99))).rejects.toBeInstanceOf(NotFoundError)
  })

  it('deletes with an audit row, and answers 404 for a missing FAQ', async () => {
    const { subject, repository, record } = setup()

    await subject.remove(ACTOR, uuid(1))

    expect(repository.delete).toHaveBeenCalledWith(uuid(1), TX)
    expect(record).toHaveBeenCalledWith(expect.objectContaining({ action: 'DELETE' }), TX)
    await expect(subject.remove(ACTOR, uuid(99))).rejects.toBeInstanceOf(NotFoundError)
  })

  it('reorders 1..n and refuses unknown ids without writing', async () => {
    const { subject, repository } = setup([faq(), faq({ id: uuid(3) })])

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
