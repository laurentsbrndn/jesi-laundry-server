import { describe, expect, it, vi } from 'vitest'
import { NotFoundError } from '../../core/errors/app-error.js'
import type { CatalogRepository, ServiceDetailRow, ServiceRow } from './catalog.repository.js'
import { servicesQuery } from './catalog.schema.js'
import { createCatalogService } from './catalog.service.js'

const serviceRow = {
  name: 'Cuci Setrika',
  slug: 'cuci-setrika',
  summary: 'Dicuci lalu disetrika',
  isFeatured: true,
  image: null,
  category: { name: 'Kiloan', slug: 'kiloan' },
  prices: [
    {
      label: 'Reguler',
      unit: 'KG',
      price: 8000,
      isStartingPrice: false,
      minQuantity: 3,
      turnaroundHours: 48,
      note: null,
    },
  ],
} satisfies ServiceRow

function build(overrides: Partial<CatalogRepository> = {}) {
  const findServices = vi.fn().mockResolvedValue({ items: [serviceRow], total: 41 })
  const repository: CatalogRepository = {
    findActiveCategories: vi.fn().mockResolvedValue([]),
    findServices,
    findServiceBySlug: vi
      .fn()
      .mockResolvedValue({ ...serviceRow, description: 'Detail' } satisfies ServiceDetailRow),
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

    const result = await service.listServices({ page: 3, pageSize: 10 })

    expect(findServices).toHaveBeenCalledWith({ skip: 20, take: 10 })
    expect(result.total).toBe(41)
  })

  it('passes only the filters that were given', async () => {
    const { service, findServices } = build()

    await service.listServices({ category: 'kiloan', featured: false, page: 1, pageSize: 20 })

    expect(findServices).toHaveBeenCalledWith({
      categorySlug: 'kiloan',
      featured: false,
      skip: 0,
      take: 20,
    })
  })

  it('maps prices as integer Rupiah and hides internal fields', async () => {
    const { service } = build()

    const { items } = await service.listServices({ page: 1, pageSize: 20 })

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

  it('returns the description on the detail view', async () => {
    const { service } = build()

    await expect(service.getService('cuci-setrika')).resolves.toMatchObject({
      description: 'Detail',
    })
  })

  it('throws NotFoundError for an unknown service', async () => {
    const { service } = build({ findServiceBySlug: vi.fn().mockResolvedValue(null) })

    await expect(service.getService('nope')).rejects.toBeInstanceOf(NotFoundError)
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
