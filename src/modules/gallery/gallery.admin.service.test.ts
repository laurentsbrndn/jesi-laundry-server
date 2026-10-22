import { describe, expect, it, vi } from 'vitest'
import type { DbTransaction, TransactionRunner } from '../../core/db/transaction.js'
import { ConflictError, NotFoundError, ValidationError } from '../../core/errors/app-error.js'
import type { GalleryAdminRepository, GalleryItemAdminRow } from './gallery.admin.repository.js'
import { createGalleryAdminService } from './gallery.admin.service.js'

const TX = { marker: 'tx' } as unknown as DbTransaction
const ACTOR = { id: 'editor-1', ipHash: 'h'.repeat(64) }
const NOW = new Date('2026-10-21T03:00:00.000Z')
const uuid = (n: number) => `0192f3a4-5b6c-7d8e-9f01-${String(n).padStart(12, '0')}`

function item(overrides: Partial<GalleryItemAdminRow> = {}): GalleryItemAdminRow {
  return {
    id: uuid(1),
    mediaId: uuid(10),
    translations: [{ locale: 'id', caption: null }],
    isPublished: true,
    sortOrder: 1,
    createdAt: NOW,
    updatedAt: NOW,
    media: null as unknown as GalleryItemAdminRow['media'],
    ...overrides,
  }
}

function setup(rows: GalleryItemAdminRow[] = [item()]) {
  const byId = new Map(rows.map((row) => [row.id, row]))
  const repository = {
    findPage: vi.fn().mockResolvedValue({ items: rows, total: rows.length }),
    find: vi.fn((id: string) => Promise.resolve(byId.get(id) ?? null)),
    mediaInGallery: vi.fn((mediaId: string) =>
      Promise.resolve([...byId.values()].some((row) => row.mediaId === mediaId)),
    ),
    nextSortOrder: vi.fn().mockResolvedValue(3),
    create: vi.fn((data: { mediaId: string; isPublished: boolean; sortOrder: number }) =>
      Promise.resolve(
        item({
          id: uuid(2),
          mediaId: data.mediaId,
          isPublished: data.isPublished,
          sortOrder: data.sortOrder,
        }),
      ),
    ),
    update: vi.fn((id: string, data: { isPublished?: boolean }, _translations?: unknown) =>
      Promise.resolve({ ...(byId.get(id) as GalleryItemAdminRow), ...data }),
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
  const subject = createGalleryAdminService({
    repository: repository as unknown as GalleryAdminRepository,
    audit: { record },
    transaction,
    assertMediaExists,
  })
  return { subject, repository, record, assertMediaExists }
}

describe('gallery admin service', () => {
  describe('removeTranslation', () => {
    it('deletes one language and audits it', async () => {
      const { subject, repository, record } = setup()

      await subject.removeTranslation(ACTOR, uuid(1), 'en')

      expect(repository.deleteTranslation).toHaveBeenCalledWith(uuid(1), 'en', TX)
      expect(record).toHaveBeenCalledWith(
        expect.objectContaining({
          metadata: { fields: ['translations'], removedLocale: 'en' },
        }),
        TX,
      )
    })

    it('refuses the default language with 400', async () => {
      const { subject } = setup()

      await expect(subject.removeTranslation(ACTOR, uuid(1), 'id')).rejects.toBeInstanceOf(
        ValidationError,
      )
    })

    it('answers 404 for a missing item or language', async () => {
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

  it('adds an item last, after checking the media exists', async () => {
    const { subject, repository, assertMediaExists } = setup()

    await subject.create(ACTOR, {
      mediaId: uuid(11),
      translations: { id: { caption: 'Mesin' } },
      isPublished: true,
    })

    expect(assertMediaExists).toHaveBeenCalledWith({ mediaId: uuid(11) })
    expect(repository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        mediaId: uuid(11),
        sortOrder: 3,
        translations: { id: { caption: 'Mesin' } },
      }),
      TX,
    )
  })

  it('gives an item without captions an empty caption in the default language', async () => {
    const { subject, repository } = setup()

    await subject.create(ACTOR, { mediaId: uuid(11), isPublished: true })

    expect(repository.create).toHaveBeenCalledWith(
      expect.objectContaining({ translations: { id: {} } }),
      TX,
    )
  })

  it('refuses the same media twice with 409 and writes nothing', async () => {
    const { subject, repository, record } = setup()

    await expect(
      subject.create(ACTOR, { mediaId: uuid(10), isPublished: true }),
    ).rejects.toBeInstanceOf(ConflictError)
    expect(repository.create).not.toHaveBeenCalled()
    expect(record).not.toHaveBeenCalled()
  })

  it('updates only caption and publication, auditing the field names', async () => {
    const { subject, repository, record } = setup()

    await subject.update(ACTOR, uuid(1), {
      translations: { en: { caption: null } },
      isPublished: false,
    })

    expect(repository.update).toHaveBeenCalledWith(
      uuid(1),
      { isPublished: false },
      { en: { caption: null } },
      TX,
    )
    expect(record).toHaveBeenCalledWith(
      expect.objectContaining({ metadata: { fields: ['isPublished'], locales: ['en'] } }),
      TX,
    )
    await expect(subject.update(ACTOR, uuid(99), { isPublished: true })).rejects.toBeInstanceOf(
      NotFoundError,
    )
  })

  it('deletes the gallery row with an audit row', async () => {
    const { subject, repository, record } = setup()

    await subject.remove(ACTOR, uuid(1))

    expect(repository.delete).toHaveBeenCalledWith(uuid(1), TX)
    expect(record).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'DELETE', entityType: 'gallery_item' }),
      TX,
    )
    await expect(subject.remove(ACTOR, uuid(99))).rejects.toBeInstanceOf(NotFoundError)
  })

  it('reorders 1..n and refuses unknown ids without writing', async () => {
    const { subject, repository } = setup([item(), item({ id: uuid(3), mediaId: uuid(13) })])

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
