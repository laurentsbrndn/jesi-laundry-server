import { describe, expect, it, vi } from 'vitest'
import type { DbTransaction, TransactionRunner } from '../../core/db/transaction.js'
import { ConflictError, NotFoundError, ValidationError } from '../../core/errors/app-error.js'
import type { PromotionAdminRow, PromotionsAdminRepository } from './promotions.admin.repository.js'
import { createPromotionsAdminService } from './promotions.admin.service.js'

const TX = { marker: 'tx' } as unknown as DbTransaction
const ACTOR = { id: 'editor-1', ipHash: 'h'.repeat(64) }
const NOW = new Date('2026-12-15T00:00:00.000Z')
const uuid = (n: number) => `0192f3a4-5b6c-7d8e-9f01-${String(n).padStart(12, '0')}`

function promotion(overrides: Partial<PromotionAdminRow> = {}): PromotionAdminRow {
  return {
    id: uuid(1),
    slug: 'diskon-akhir-tahun',
    translations: [
      {
        locale: 'id',
        title: 'Diskon Akhir Tahun',
        description: null,
        badgeText: null,
        terms: null,
      },
    ],
    imageId: null,
    startsAt: new Date('2026-12-01T00:00:00.000Z'),
    endsAt: new Date('2026-12-31T00:00:00.000Z'),
    isActive: true,
    sortOrder: 1,
    createdAt: NOW,
    updatedAt: NOW,
    image: null,
    ...overrides,
  }
}

function setup(rows: PromotionAdminRow[] = [promotion()], takenSlugs: string[] = []) {
  const byId = new Map(rows.map((row) => [row.id, row]))
  const taken = new Set(takenSlugs)
  const repository = {
    findPage: vi.fn().mockResolvedValue({ items: rows, total: rows.length }),
    find: vi.fn((id: string) => Promise.resolve(byId.get(id) ?? null)),
    slugTaken: vi.fn((slug: string, exceptId?: string) =>
      Promise.resolve(
        taken.has(slug) ||
          [...byId.values()].some((row) => row.slug === slug && row.id !== exceptId),
      ),
    ),
    nextSortOrder: vi.fn().mockResolvedValue(4),
    create: vi.fn((data: Pick<PromotionAdminRow, 'startsAt' | 'endsAt' | 'slug'>) =>
      Promise.resolve(
        promotion({ id: uuid(2), startsAt: data.startsAt, endsAt: data.endsAt, slug: data.slug }),
      ),
    ),
    update: vi.fn((id: string, data: Partial<PromotionAdminRow>, _translations?: unknown) =>
      Promise.resolve({ ...(byId.get(id) as PromotionAdminRow), ...data }),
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
  const subject = createPromotionsAdminService({
    repository: repository as unknown as PromotionsAdminRepository,
    audit: { record },
    transaction,
    assertMediaExists,
    now: () => NOW,
  })
  return { subject, repository, record, assertMediaExists }
}

const input = {
  translations: { id: { title: 'Promo Baru' } },
  startsAt: new Date('2026-12-10T00:00:00.000Z'),
  endsAt: new Date('2026-12-20T00:00:00.000Z'),
  isActive: true,
}

describe('create', () => {
  it('generates a slug, appends at the end, checks media, and audits field names only', async () => {
    const { subject, repository, record, assertMediaExists } = setup()

    const result = await subject.create(ACTOR, { ...input, imageId: uuid(77) })

    expect(assertMediaExists).toHaveBeenCalledWith({ imageId: uuid(77) })
    expect(repository.create).toHaveBeenCalledWith(
      expect.objectContaining({ slug: 'promo-baru', sortOrder: 4 }),
      TX,
    )
    expect(result.warnings).toEqual([])
    const entry = record.mock.calls[0]?.[0] as { metadata: unknown }
    expect(entry.metadata).toEqual({
      fields: ['translations', 'startsAt', 'endsAt', 'isActive', 'imageId'],
      locales: ['id'],
    })
  })

  it('suffixes a taken generated slug but refuses a taken supplied one', async () => {
    const { subject, repository } = setup([promotion()], ['promo-baru'])

    await subject.create(ACTOR, input)
    expect(repository.create).toHaveBeenCalledWith(
      expect.objectContaining({ slug: 'promo-baru-2' }),
      TX,
    )
    await expect(subject.create(ACTOR, { ...input, slug: 'promo-baru' })).rejects.toBeInstanceOf(
      ConflictError,
    )
  })

  it('rejects a title with no letters or digits', async () => {
    const { subject } = setup()

    await expect(
      subject.create(ACTOR, { ...input, translations: { id: { title: '!!!' } } }),
    ).rejects.toBeInstanceOf(ValidationError)
  })

  it('warns when the promotion has already ended, and still saves it', async () => {
    const { subject, repository } = setup()

    const result = await subject.create(ACTOR, {
      ...input,
      startsAt: new Date('2026-01-01T00:00:00.000Z'),
      endsAt: new Date('2026-02-01T00:00:00.000Z'),
    })

    expect(repository.create).toHaveBeenCalled()
    expect(result.warnings).toEqual([expect.objectContaining({ field: 'endsAt' })])
    expect(result.data.state).toBe('ended')
  })
})

describe('update', () => {
  it('checks the end against the stored start when only the end is sent', async () => {
    const { subject, repository } = setup()

    await expect(
      subject.update(ACTOR, uuid(1), { endsAt: new Date('2026-11-30T00:00:00.000Z') }),
    ).rejects.toBeInstanceOf(ValidationError)
    expect(repository.update).not.toHaveBeenCalled()
    await expect(
      subject.update(ACTOR, uuid(1), { endsAt: new Date('2027-01-31T00:00:00.000Z') }),
    ).resolves.toBeDefined()
  })

  it('checks the start against the stored end when only the start is sent', async () => {
    const { subject } = setup()

    await expect(
      subject.update(ACTOR, uuid(1), { startsAt: new Date('2027-02-01T00:00:00.000Z') }),
    ).rejects.toBeInstanceOf(ValidationError)
  })

  it("answers 404, and 409 for another promotion's slug but not its own", async () => {
    const { subject } = setup([promotion(), promotion({ id: uuid(3), slug: 'lain' })])

    await expect(subject.update(ACTOR, uuid(99), { isActive: false })).rejects.toBeInstanceOf(
      NotFoundError,
    )
    await expect(subject.update(ACTOR, uuid(1), { slug: 'lain' })).rejects.toBeInstanceOf(
      ConflictError,
    )
    await expect(
      subject.update(ACTOR, uuid(1), { slug: 'diskon-akhir-tahun', isActive: false }),
    ).resolves.toBeDefined()
  })

  it('audits changed field names only', async () => {
    const { subject, record } = setup()

    await subject.update(ACTOR, uuid(1), {
      isActive: false,
      translations: { en: { title: 'Judul rahasia', badgeText: '50%' } },
    })

    const entry = record.mock.calls[0]?.[0] as { metadata: unknown }
    expect(entry.metadata).toEqual({ fields: ['isActive'], locales: ['en'] })
    expect(JSON.stringify(record.mock.calls)).not.toContain('rahasia')
  })
})

describe('translations', () => {
  it('passes the translations to the repository together with the changes', async () => {
    const { subject, repository } = setup()
    const translations = { en: { title: 'Year-end discount' } }

    await subject.update(ACTOR, uuid(1), { translations })

    expect(repository.update).toHaveBeenCalledWith(uuid(1), {}, translations, TX)
  })

  it('removes one language, but never the default one, and answers 404 when absent', async () => {
    const { subject, repository } = setup()

    await subject.removeTranslation(ACTOR, uuid(1), 'en')
    expect(repository.deleteTranslation).toHaveBeenCalledWith(uuid(1), 'en', TX)
    await expect(subject.removeTranslation(ACTOR, uuid(1), 'id')).rejects.toBeInstanceOf(
      ValidationError,
    )
    await expect(subject.removeTranslation(ACTOR, uuid(99), 'en')).rejects.toBeInstanceOf(
      NotFoundError,
    )
    repository.deleteTranslation.mockResolvedValueOnce(0)
    await expect(subject.removeTranslation(ACTOR, uuid(1), 'en')).rejects.toBeInstanceOf(
      NotFoundError,
    )
  })
})

describe('state', () => {
  it.each([
    ['running', {}],
    ['inactive', { isActive: false }],
    [
      'scheduled',
      {
        startsAt: new Date('2027-01-01T00:00:00.000Z'),
        endsAt: new Date('2027-02-01T00:00:00.000Z'),
      },
    ],
    [
      'ended',
      {
        startsAt: new Date('2026-01-01T00:00:00.000Z'),
        endsAt: new Date('2026-02-01T00:00:00.000Z'),
      },
    ],
  ])('is %s', async (state, override) => {
    const { subject } = setup([promotion(override)])

    expect((await subject.get(uuid(1))).state).toBe(state)
  })

  it('passes the state filter and the clock to the repository', async () => {
    const { subject, repository } = setup()

    await subject.list({ page: 1, pageSize: 20, state: 'running' })

    expect(repository.findPage).toHaveBeenCalledWith(
      expect.objectContaining({ state: 'running', now: NOW }),
    )
  })
})

describe('delete and reorder', () => {
  it('deletes with an audit row, and answers 404 for a missing promotion', async () => {
    const { subject, repository, record } = setup()

    await subject.remove(ACTOR, uuid(1))
    expect(repository.delete).toHaveBeenCalledWith(uuid(1), TX)
    expect(record).toHaveBeenCalledWith(expect.objectContaining({ action: 'DELETE' }), TX)
    await expect(subject.remove(ACTOR, uuid(99))).rejects.toBeInstanceOf(NotFoundError)
  })

  it('reorders 1..n and refuses unknown ids without writing', async () => {
    const { subject, repository } = setup([promotion(), promotion({ id: uuid(3), slug: 'b' })])

    await subject.reorder(ACTOR, [uuid(3), uuid(1)])
    expect(repository.setSortOrder.mock.calls).toEqual([
      [uuid(3), 1, TX],
      [uuid(1), 2, TX],
    ])
    repository.setSortOrder.mockClear()
    await expect(subject.reorder(ACTOR, [uuid(1), uuid(99)])).rejects.toBeInstanceOf(
      ValidationError,
    )
    expect(repository.setSortOrder).not.toHaveBeenCalled()
  })
})
