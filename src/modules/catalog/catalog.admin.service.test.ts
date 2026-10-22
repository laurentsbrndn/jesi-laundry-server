import { describe, expect, it, vi } from 'vitest'
import type { DbTransaction, TransactionRunner } from '../../core/db/transaction.js'
import { ConflictError, NotFoundError, ValidationError } from '../../core/errors/app-error.js'
import type {
  CatalogAdminRepository,
  CategoryAdminRow,
  PriceAdminRow,
  ServiceAdminRow,
} from './catalog.admin.repository.js'
import { createCatalogAdminService } from './catalog.admin.service.js'

const TX = { marker: 'tx' } as unknown as DbTransaction
const ACTOR = { id: 'editor-1', ipHash: 'h'.repeat(64) }
const NOW = new Date('2026-10-21T03:00:00.000Z')
const uuid = (n: number) => `0192f3a4-5b6c-7d8e-9f01-${String(n).padStart(12, '0')}`

function category(overrides: Partial<CategoryAdminRow> = {}): CategoryAdminRow {
  return {
    id: uuid(1),
    slug: 'kiloan',
    translations: [{ locale: 'id', name: 'Kiloan', description: null }],
    isActive: true,
    sortOrder: 1,
    createdAt: NOW,
    updatedAt: NOW,
    _count: { services: 0 },
    ...overrides,
  }
}

function service(overrides: Partial<ServiceAdminRow> = {}): ServiceAdminRow {
  return {
    id: uuid(10),
    categoryId: uuid(1),
    slug: 'cuci-kering',
    translations: [
      { locale: 'id', name: 'Cuci Kering', summary: 'Cuci dan lipat', description: null },
    ],
    imageId: null,
    isFeatured: false,
    isActive: true,
    sortOrder: 1,
    createdAt: NOW,
    updatedAt: NOW,
    category: {
      id: uuid(1),
      slug: 'kiloan',
      isActive: true,
      translations: [{ locale: 'id', name: 'Kiloan' }],
    },
    image: null,
    _count: { prices: 1 },
    ...overrides,
  }
}

function price(overrides: Partial<PriceAdminRow> = {}): PriceAdminRow {
  return {
    id: uuid(20),
    serviceId: uuid(10),
    translations: [{ locale: 'id', label: 'Reguler', note: null }],
    unit: 'KG',
    price: 6000,
    isStartingPrice: false,
    minQuantity: null,
    turnaroundHours: null,
    isActive: true,
    sortOrder: 1,
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  }
}

interface Options {
  categories?: CategoryAdminRow[]
  services?: ServiceAdminRow[]
  prices?: PriceAdminRow[]
  takenCategorySlugs?: string[]
  takenServiceSlugs?: string[]
}

function setup(options: Options = {}) {
  const categories = new Map((options.categories ?? [category()]).map((row) => [row.id, row]))
  const services = new Map((options.services ?? [service()]).map((row) => [row.id, row]))
  const prices = new Map((options.prices ?? [price()]).map((row) => [row.id, row]))
  const takenCategorySlugs = new Set(options.takenCategorySlugs ?? [])
  const takenServiceSlugs = new Set(options.takenServiceSlugs ?? [])

  const repository = {
    findCategoryPage: vi.fn().mockResolvedValue({ items: [...categories.values()], total: 1 }),
    findCategory: vi.fn((id: string) => Promise.resolve(categories.get(id) ?? null)),
    categorySlugTaken: vi.fn((slug: string) => Promise.resolve(takenCategorySlugs.has(slug))),
    nextCategorySortOrder: vi.fn().mockResolvedValue(5),
    createCategory: vi.fn((data: { slug: string; isActive: boolean; sortOrder: number }) =>
      Promise.resolve(category({ id: uuid(2), slug: data.slug })),
    ),
    updateCategory: vi.fn((id: string, data: Partial<CategoryAdminRow>, _translations?: unknown) =>
      Promise.resolve({ ...(categories.get(id) as CategoryAdminRow), ...data }),
    ),
    deleteCategoryTranslation: vi.fn().mockResolvedValue(1),
    deleteCategory: vi.fn().mockResolvedValue(undefined),
    findServicesOfCategory: vi.fn((categoryId: string) =>
      Promise.resolve(
        [...services.values()]
          .filter((row) => row.categoryId === categoryId)
          .map((row) => ({ id: row.id, translations: row.translations })),
      ),
    ),
    findExistingCategoryIds: vi.fn((ids: readonly string[]) =>
      Promise.resolve(ids.filter((id) => categories.has(id))),
    ),
    setCategorySortOrder: vi.fn((_id: string, _order: number) => Promise.resolve()),

    findServicePage: vi.fn().mockResolvedValue({ items: [...services.values()], total: 1 }),
    findService: vi.fn((id: string) => Promise.resolve(services.get(id) ?? null)),
    findServiceDetail: vi.fn(),
    serviceSlugTaken: vi.fn((slug: string, exceptId?: string) =>
      Promise.resolve(
        takenServiceSlugs.has(slug) ||
          [...services.values()].some((row) => row.slug === slug && row.id !== exceptId),
      ),
    ),
    nextServiceSortOrder: vi.fn().mockResolvedValue(9),
    createService: vi.fn((data: { slug: string; isActive: boolean }) =>
      Promise.resolve(
        service({ id: uuid(11), _count: { prices: 0 }, slug: data.slug, isActive: data.isActive }),
      ),
    ),
    updateService: vi.fn((id: string, data: Partial<ServiceAdminRow>, _translations?: unknown) =>
      Promise.resolve({ ...(services.get(id) as ServiceAdminRow), ...data }),
    ),
    deleteServiceTranslation: vi.fn().mockResolvedValue(1),
    deleteService: vi.fn().mockResolvedValue(undefined),
    findServiceIdsOfCategory: vi.fn((categoryId: string, ids: readonly string[]) =>
      Promise.resolve(ids.filter((id) => services.get(id)?.categoryId === categoryId)),
    ),
    setServiceSortOrder: vi.fn((_id: string, _order: number) => Promise.resolve()),
    countActivePrices: vi.fn().mockResolvedValue(1),

    findPrices: vi.fn(() => Promise.resolve([...prices.values()])),
    findPrice: vi.fn((id: string) => Promise.resolve(prices.get(id) ?? null)),
    priceLabelTaken: vi.fn((serviceId: string, locale: string, label: string, exceptId?: string) =>
      Promise.resolve(
        [...prices.values()].some(
          (row) =>
            row.serviceId === serviceId &&
            row.id !== exceptId &&
            row.translations.some(
              (text) => text.locale === locale && text.label.toLowerCase() === label.toLowerCase(),
            ),
        ),
      ),
    ),
    nextPriceSortOrder: vi.fn().mockResolvedValue(3),
    createPrice: vi.fn((serviceId: string, data: { price: number }) =>
      Promise.resolve(price({ id: uuid(21), serviceId, price: data.price })),
    ),
    updatePrice: vi.fn((id: string, data: Partial<PriceAdminRow>, _translations?: unknown) =>
      Promise.resolve({ ...(prices.get(id) as PriceAdminRow), ...data }),
    ),
    deletePriceTranslation: vi.fn().mockResolvedValue(1),
    deletePrice: vi.fn().mockResolvedValue(undefined),
    findPriceIdsOfService: vi.fn((serviceId: string, ids: readonly string[]) =>
      Promise.resolve(ids.filter((id) => prices.get(id)?.serviceId === serviceId)),
    ),
    setPriceSortOrder: vi.fn((_id: string, _order: number) => Promise.resolve()),
  }

  const record = vi.fn().mockResolvedValue(undefined)
  const assertMediaExists = vi.fn().mockResolvedValue(undefined)
  const transaction: TransactionRunner = (work) => work(TX)
  const subject = createCatalogAdminService({
    repository: repository as unknown as CatalogAdminRepository,
    audit: { record },
    transaction,
    assertMediaExists,
  })
  return { subject, repository, record, assertMediaExists }
}

describe('categories', () => {
  it('generates a slug, appends at the end, and audits field names only', async () => {
    const { subject, repository, record } = setup()

    const result = await subject.createCategory(ACTOR, {
      translations: { id: { name: 'Sepatu & Tas' }, en: { name: 'Shoes & Bags' } },
      isActive: true,
    })

    expect(repository.createCategory).toHaveBeenCalledWith(
      expect.objectContaining({
        slug: 'sepatu-tas',
        sortOrder: 5,
        translations: { id: { name: 'Sepatu & Tas' }, en: { name: 'Shoes & Bags' } },
      }),
      TX,
    )
    expect(result.slug).toBe('sepatu-tas')
    expect(record).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'CREATE',
        entityType: 'service_category',
        metadata: { fields: ['translations', 'isActive'], locales: ['id', 'en'] },
      }),
      TX,
    )
  })

  it('suffixes a taken generated slug but refuses a taken supplied one', async () => {
    const { subject, repository } = setup({ takenCategorySlugs: ['kiloan'] })

    await subject.createCategory(ACTOR, {
      translations: { id: { name: 'Kiloan' } },
      isActive: true,
    })
    expect(repository.createCategory).toHaveBeenCalledWith(
      expect.objectContaining({ slug: 'kiloan-2' }),
      TX,
    )
    await expect(
      subject.createCategory(ACTOR, {
        translations: { id: { name: 'Lain' } },
        slug: 'kiloan',
        isActive: true,
      }),
    ).rejects.toBeInstanceOf(ConflictError)
  })

  it('rejects a name that yields no slug', async () => {
    const { subject, repository } = setup()

    await expect(
      subject.createCategory(ACTOR, { translations: { id: { name: '!!' } }, isActive: true }),
    ).rejects.toBeInstanceOf(ValidationError)
    expect(repository.createCategory).not.toHaveBeenCalled()
  })

  it('answers 404 for a missing category and 409 for a slug conflict on update', async () => {
    const { subject } = setup({ takenCategorySlugs: ['satuan'] })

    await expect(
      subject.updateCategory(ACTOR, uuid(99), { isActive: false }),
    ).rejects.toBeInstanceOf(NotFoundError)
    await expect(subject.updateCategory(ACTOR, uuid(1), { slug: 'satuan' })).rejects.toBeInstanceOf(
      ConflictError,
    )
  })

  it('refuses to delete a category that has services and lists them', async () => {
    const { subject, repository, record } = setup({
      categories: [category({ _count: { services: 1 } })],
    })

    const error = await subject.removeCategory(ACTOR, uuid(1)).catch((e: unknown) => e)

    expect(error).toBeInstanceOf(ConflictError)
    expect((error as ConflictError).details).toEqual([
      { type: 'service', id: uuid(10), name: 'Cuci Kering' },
    ])
    expect(repository.deleteCategory).not.toHaveBeenCalled()
    expect(record).not.toHaveBeenCalled()
  })

  it('deletes an empty category with an audit row', async () => {
    const { subject, repository, record } = setup()

    await subject.removeCategory(ACTOR, uuid(1))

    expect(repository.deleteCategory).toHaveBeenCalledWith(uuid(1), TX)
    expect(record).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'DELETE', entityId: uuid(1) }),
      TX,
    )
  })

  it('reorders 1..n and refuses unknown ids without writing', async () => {
    const { subject, repository } = setup({
      categories: [category(), category({ id: uuid(2), slug: 'satuan' })],
    })

    await subject.reorderCategories(ACTOR, [uuid(2), uuid(1)])
    expect(repository.setCategorySortOrder.mock.calls).toEqual([
      [uuid(2), 1, TX],
      [uuid(1), 2, TX],
    ])

    repository.setCategorySortOrder.mockClear()
    await expect(subject.reorderCategories(ACTOR, [uuid(1), uuid(99)])).rejects.toBeInstanceOf(
      ValidationError,
    )
    expect(repository.setCategorySortOrder).not.toHaveBeenCalled()
  })
})

describe('translations', () => {
  it.each([
    ['category', 'removeCategoryTranslation', 'deleteCategoryTranslation', uuid(1)],
    ['service', 'removeServiceTranslation', 'deleteServiceTranslation', uuid(10)],
    ['price', 'removePriceTranslation', 'deletePriceTranslation', uuid(20)],
  ] as const)('removes one language of a %s and audits it', async (_what, method, repo, id) => {
    const { subject, repository, record } = setup()

    await subject[method](ACTOR, id, 'en')

    expect(repository[repo]).toHaveBeenCalledWith(id, 'en', TX)
    expect(record).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'UPDATE',
        metadata: { fields: ['translations'], removedLocale: 'en' },
      }),
      TX,
    )
  })

  it.each([
    ['removeCategoryTranslation', uuid(1)],
    ['removeServiceTranslation', uuid(10)],
    ['removePriceTranslation', uuid(20)],
  ] as const)('%s refuses the default language with 400 and writes nothing', async (method, id) => {
    const { subject, record } = setup()

    await expect(subject[method](ACTOR, id, 'id')).rejects.toBeInstanceOf(ValidationError)
    expect(record).not.toHaveBeenCalled()
  })

  it('answers 404 for a missing parent or a language without translation', async () => {
    const { subject, repository } = setup()

    await expect(subject.removeServiceTranslation(ACTOR, uuid(99), 'en')).rejects.toBeInstanceOf(
      NotFoundError,
    )
    repository.deleteServiceTranslation.mockResolvedValueOnce(0)
    await expect(subject.removeServiceTranslation(ACTOR, uuid(10), 'en')).rejects.toBeInstanceOf(
      NotFoundError,
    )
  })

  it('keeps price labels unique per language: the same label in another language is fine', async () => {
    const { subject } = setup()

    await expect(
      subject.updatePrice(ACTOR, uuid(20), { translations: { en: { label: 'Reguler' } } }),
    ).resolves.toBeDefined()
    await expect(
      subject.createPrice(ACTOR, uuid(10), {
        translations: { id: { label: 'Baru' }, en: { label: 'Reguler' } },
        unit: 'KG',
        price: 1,
        isStartingPrice: false,
        isActive: true,
      }),
    ).resolves.toBeDefined()
  })

  it('writes the default and extra languages of a new service in one create', async () => {
    const { subject, repository } = setup()
    const translations = {
      id: { name: 'Bed Cover', summary: 'Cuci' },
      en: { name: 'Bed Cover', summary: 'Wash' },
    }

    await subject.createService(ACTOR, {
      categoryId: uuid(1),
      translations,
      isFeatured: false,
      isActive: true,
    })

    expect(repository.createService).toHaveBeenCalledWith(
      expect.objectContaining({ translations }),
      TX,
    )
  })
})

describe('services', () => {
  const input = {
    categoryId: uuid(1),
    translations: { id: { name: 'Bed Cover', summary: 'Cuci bed cover' } },
    isFeatured: false,
    isActive: true,
  }

  it('creates at the end of its category and warns that it has no active price', async () => {
    const { subject, repository, assertMediaExists } = setup()

    const result = await subject.createService(ACTOR, { ...input, imageId: uuid(77) })

    expect(assertMediaExists).toHaveBeenCalledWith({ imageId: uuid(77) })
    expect(repository.nextServiceSortOrder).toHaveBeenCalledWith(uuid(1), TX)
    expect(repository.createService).toHaveBeenCalledWith(
      expect.objectContaining({ slug: 'bed-cover', sortOrder: 9 }),
      TX,
    )
    expect(result.warnings).toEqual([expect.objectContaining({ field: 'prices' })])
  })

  it('does not warn for an inactive service', async () => {
    const { subject } = setup()

    const result = await subject.createService(ACTOR, { ...input, isActive: false })

    expect(result.warnings).toEqual([])
  })

  it('answers 400 on categoryId for a missing category and writes nothing', async () => {
    const { subject, repository } = setup()

    const error = await subject
      .createService(ACTOR, { ...input, categoryId: uuid(99) })
      .catch((e: unknown) => e)

    expect(error).toBeInstanceOf(ValidationError)
    expect(JSON.stringify((error as ValidationError).details)).toContain('body.categoryId')
    expect(repository.createService).not.toHaveBeenCalled()
  })

  it('does not warn when an active price exists', async () => {
    const { subject } = setup()

    const result = await subject.updateService(ACTOR, uuid(10), {
      translations: { en: { name: 'Dry Wash', summary: 'New' } },
    })

    expect(result.warnings).toEqual([])
  })

  it('moves a service to the end of the new category', async () => {
    const { subject, repository } = setup({
      categories: [category(), category({ id: uuid(2), slug: 'satuan' })],
    })

    await subject.updateService(ACTOR, uuid(10), { categoryId: uuid(2) })

    expect(repository.updateService).toHaveBeenCalledWith(
      uuid(10),
      { categoryId: uuid(2), sortOrder: 9 },
      undefined,
      TX,
    )
  })

  it('keeps the order when the category stays the same, and checks slug and media', async () => {
    const { subject, repository, assertMediaExists } = setup({
      services: [service(), service({ id: uuid(11), slug: 'lain' })],
    })

    await subject.updateService(ACTOR, uuid(10), { categoryId: uuid(1), imageId: uuid(5) })
    expect(repository.updateService).toHaveBeenCalledWith(
      uuid(10),
      { categoryId: uuid(1), imageId: uuid(5) },
      undefined,
      TX,
    )
    expect(assertMediaExists).toHaveBeenCalledWith({ imageId: uuid(5) })
    await expect(subject.updateService(ACTOR, uuid(10), { slug: 'lain' })).rejects.toBeInstanceOf(
      ConflictError,
    )
    await expect(
      subject.updateService(ACTOR, uuid(10), { categoryId: uuid(99) }),
    ).rejects.toBeInstanceOf(ValidationError)
  })

  it('deletes a service and audits it', async () => {
    const { subject, repository, record } = setup()

    await subject.removeService(ACTOR, uuid(10))

    expect(repository.deleteService).toHaveBeenCalledWith(uuid(10), TX)
    expect(record).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'DELETE', entityType: 'service' }),
      TX,
    )
    await expect(subject.removeService(ACTOR, uuid(99))).rejects.toBeInstanceOf(NotFoundError)
  })

  it('refuses to reorder services that belong to another category', async () => {
    const { subject, repository } = setup({
      services: [service(), service({ id: uuid(11), categoryId: uuid(2) })],
    })

    await expect(
      subject.reorderServices(ACTOR, uuid(1), [uuid(10), uuid(11)]),
    ).rejects.toBeInstanceOf(ValidationError)
    expect(repository.setServiceSortOrder).not.toHaveBeenCalled()
    await expect(subject.reorderServices(ACTOR, uuid(99), [uuid(10)])).rejects.toBeInstanceOf(
      NotFoundError,
    )
  })
})

describe('prices', () => {
  const input = {
    translations: { id: { label: 'Express 6 jam' } },
    unit: 'KG' as const,
    price: 0,
    isStartingPrice: false,
    isActive: true,
  }

  it('creates a price at the end and allows 0 (free)', async () => {
    const { subject, repository } = setup()

    const result = await subject.createPrice(ACTOR, uuid(10), input)

    expect(repository.createPrice).toHaveBeenCalledWith(
      uuid(10),
      expect.objectContaining({ price: 0, sortOrder: 3 }),
      TX,
    )
    expect(result.data.price).toBe(0)
    expect(result.warnings).toEqual([])
  })

  it('refuses a duplicate label (any letter case) and a missing service', async () => {
    const { subject } = setup()

    await expect(
      subject.createPrice(ACTOR, uuid(10), {
        ...input,
        translations: { id: { label: 'REGULER' } },
      }),
    ).rejects.toBeInstanceOf(ConflictError)
    await expect(subject.createPrice(ACTOR, uuid(99), input)).rejects.toBeInstanceOf(NotFoundError)
  })

  it('warns when deactivating the last active price of an active service', async () => {
    const { subject, repository } = setup()
    repository.findService.mockResolvedValueOnce(service({ _count: { prices: 0 } }))

    const result = await subject.updatePrice(ACTOR, uuid(20), { isActive: false })

    expect(result.warnings).toEqual([expect.objectContaining({ field: 'prices' })])
  })

  it("lets a price keep its own label and refuses another price's label", async () => {
    const { subject } = setup({
      prices: [
        price(),
        price({
          id: uuid(21),
          translations: [{ locale: 'id', label: 'Express', note: null }],
        }),
      ],
    })

    await expect(
      subject.updatePrice(ACTOR, uuid(20), {
        translations: { id: { label: 'reguler' } },
        price: 7000,
      }),
    ).resolves.toBeDefined()
    await expect(
      subject.updatePrice(ACTOR, uuid(20), { translations: { id: { label: 'express' } } }),
    ).rejects.toBeInstanceOf(ConflictError)
    await expect(subject.updatePrice(ACTOR, uuid(99), { price: 1 })).rejects.toBeInstanceOf(
      NotFoundError,
    )
  })

  it('deletes a price and audits the service id only', async () => {
    const { subject, repository, record } = setup()

    await subject.removePrice(ACTOR, uuid(20))

    expect(repository.deletePrice).toHaveBeenCalledWith(uuid(20), TX)
    expect(record).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'DELETE', metadata: { serviceId: uuid(10) } }),
      TX,
    )
  })

  it('audits changed field names, never the values', async () => {
    const { subject, record } = setup()

    await subject.updatePrice(ACTOR, uuid(20), {
      price: 12345,
      translations: { en: { label: 'Regular', note: 'rahasia' } },
    })

    const entry = record.mock.calls[0]?.[0] as { metadata: unknown }
    expect(entry.metadata).toEqual({
      fields: ['price'],
      locales: ['en'],
      serviceId: uuid(10),
    })
    expect(JSON.stringify(record.mock.calls)).not.toContain('12345')
  })

  it('refuses to reorder prices of another service', async () => {
    const { subject, repository } = setup({
      prices: [price(), price({ id: uuid(21), serviceId: uuid(11) })],
    })

    await expect(
      subject.reorderPrices(ACTOR, uuid(10), [uuid(20), uuid(21)]),
    ).rejects.toBeInstanceOf(ValidationError)
    expect(repository.setPriceSortOrder).not.toHaveBeenCalled()
  })
})
