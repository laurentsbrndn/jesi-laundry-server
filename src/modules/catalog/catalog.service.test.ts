import { describe, expect, it, vi } from 'vitest'
import { NotFoundError } from '../../core/errors/app-error.js'
import type { CatalogRepository, ServiceDetailRow, ServiceRow } from './catalog.repository.js'
import { servicesQuery } from './catalog.schema.js'
import { createCatalogService } from './catalog.service.js'

const serviceRow = {
  slug: 'cuci-setrika',
  isFeatured: true,
  image: null,
  translations: [
    { locale: 'id', name: 'Cuci Setrika', summary: 'Dicuci lalu disetrika' },
    { locale: 'en', name: 'Wash and Iron', summary: 'Washed, then ironed' },
  ],
  category: {
    slug: 'kiloan',
    translations: [
      { locale: 'id', name: 'Kiloan' },
      { locale: 'en', name: 'By the kilo' },
    ],
  },
  prices: [
    {
      unit: 'KG',
      price: 8000,
      isStartingPrice: false,
      minQuantity: 3,
      turnaroundHours: 48,
      translations: [
        { locale: 'id', label: 'Reguler', note: null },
        { locale: 'en', label: 'Regular', note: 'Min. 3 kg' },
      ],
    },
  ],
} satisfies ServiceRow

function build(overrides: Partial<CatalogRepository> = {}) {
  const findServices = vi.fn().mockResolvedValue({ items: [serviceRow], total: 41 })
  const repository: CatalogRepository = {
    findActiveCategories: vi.fn().mockResolvedValue([]),
    findServices,
    findServiceBySlug: vi.fn().mockResolvedValue({
      ...serviceRow,
      translations: serviceRow.translations.map((text) => ({ ...text, description: 'Detail' })),
    } satisfies ServiceDetailRow),
    findPublicServiceId: vi.fn().mockResolvedValue('service-id'),
    findFeaturedServices: vi.fn().mockResolvedValue([serviceRow]),
    findPriceRange: vi.fn().mockResolvedValue({ min: 5000, max: 45000 }),
    ...overrides,
  }
  return { findServices, service: createCatalogService(repository) }
}

describe('catalog service', () => {
  it('translates page and pageSize into skip and take', async () => {
    const { service, findServices } = build()

    const result = await service.listServices({ page: 3, pageSize: 10 }, 'id')

    expect(findServices).toHaveBeenCalledWith({ skip: 20, take: 10, locale: 'id' })
    expect(result.total).toBe(41)
  })

  it('passes only the filters that were given', async () => {
    const { service, findServices } = build()

    await service.listServices({ category: 'kiloan', featured: false, page: 1, pageSize: 20 }, 'id')

    expect(findServices).toHaveBeenCalledWith({
      categorySlug: 'kiloan',
      featured: false,
      skip: 0,
      take: 20,
      locale: 'id',
    })
  })

  it('maps prices as integer Rupiah and hides internal fields', async () => {
    const { service } = build()

    const { items } = await service.listServices({ page: 1, pageSize: 20 }, 'id')

    expect(items[0]?.prices[0]).toEqual({
      label: 'Reguler',
      unit: 'KG',
      price: 8000,
      isStartingPrice: false,
      minQuantity: 3,
      turnaroundHours: 48,
      note: null,
    })
    for (const key of ['id', 'sortOrder', 'isActive', 'createdAt', 'categoryId']) {
      expect(items[0]).not.toHaveProperty(key)
    }
  })

  it('shows the requested language and marks no fallback when it exists', async () => {
    const { service } = build()

    const { items } = await service.listServices({ page: 1, pageSize: 20 }, 'en')

    expect(items[0]).toMatchObject({
      name: 'Wash and Iron',
      category: { name: 'By the kilo', slug: 'kiloan' },
      fallback: false,
    })
    expect(items[0]?.prices[0]).toMatchObject({ label: 'Regular', note: 'Min. 3 kg' })
  })

  it('falls back to the default language per item and flags it', async () => {
    const onlyDefault = {
      ...serviceRow,
      translations: [serviceRow.translations[0]],
    }
    const { service } = build({
      findServices: vi.fn().mockResolvedValue({ items: [onlyDefault, serviceRow], total: 2 }),
    })

    const { items } = await service.listServices({ page: 1, pageSize: 20 }, 'en')

    expect(items[0]).toMatchObject({ name: 'Cuci Setrika', fallback: true })
    expect(items[1]).toMatchObject({ name: 'Wash and Iron', fallback: false })
  })

  it('flags a fallback that happens in a nested price', async () => {
    const [price] = serviceRow.prices
    const { service } = build({
      findServices: vi.fn().mockResolvedValue({
        items: [{ ...serviceRow, prices: [{ ...price, translations: [price?.translations[0]] }] }],
        total: 1,
      }),
    })

    const { items } = await service.listServices({ page: 1, pageSize: 20 }, 'en')

    expect(items[0]).toMatchObject({ name: 'Wash and Iron', fallback: true })
    expect(items[0]?.prices[0]?.label).toBe('Reguler')
  })

  it('returns the description on the detail view', async () => {
    const { service } = build()

    await expect(service.getService('cuci-setrika', 'id')).resolves.toMatchObject({
      description: 'Detail',
    })
  })

  it('throws NotFoundError for an unknown service', async () => {
    const { service } = build({ findServiceBySlug: vi.fn().mockResolvedValue(null) })

    await expect(service.getService('nope', 'id')).rejects.toBeInstanceOf(NotFoundError)
  })
})

describe('servicesQuery', () => {
  it('applies pagination defaults and parses the featured flag', () => {
    expect(servicesQuery.parse({ featured: 'true', category: 'kiloan' })).toEqual({
      page: 1,
      pageSize: 20,
      featured: true,
      category: 'kiloan',
    })
  })

  it.each([{ featured: 'yes' }, { category: 'Bad Slug' }, { pageSize: '101' }])(
    'rejects %j',
    (query) => {
      expect(servicesQuery.safeParse(query).success).toBe(false)
    },
  )
})
