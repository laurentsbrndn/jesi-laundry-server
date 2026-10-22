import { describe, expect, it, vi } from 'vitest'
import { NotFoundError } from '../../core/errors/app-error.js'
import type { OutletDetailRow, OutletRow, OutletsRepository } from './outlets.repository.js'
import { createOutletsService } from './outlets.service.js'

const row = {
  name: 'A',
  slug: 'a',
  addressLine: 'Jl. A',
  village: null,
  district: 'D',
  city: 'C',
  province: 'P',
  postalCode: null,
  latitude: 1,
  longitude: 2,
  googlePlaceId: null,
  googleMapsUrl: null,
  phone: null,
  whatsappNumber: null,
  isPrimary: true,
  photo: null,
  operatingHours: [],
} satisfies OutletRow

const businessProfile = {
  getContactDefaults: () =>
    Promise.resolve({
      whatsappNumber: null,
      whatsappGreeting: null,
      timezone: 'Asia/Jakarta',
      fallback: false,
    }),
}

function build(overrides: Partial<OutletsRepository> = {}) {
  const findActiveBySlug = vi
    .fn()
    .mockResolvedValue({ ...row, serviceAreas: [] } satisfies OutletDetailRow)
  const repository: OutletsRepository = {
    findActive: vi.fn().mockResolvedValue([row]),
    findActiveBySlug,
    findActiveId: vi.fn().mockResolvedValue('outlet-id'),
    findPrimary: vi.fn().mockResolvedValue(row),
    ...overrides,
  }
  return { findActiveBySlug, service: createOutletsService({ repository, businessProfile }) }
}

describe('outlets service', () => {
  it('lists active outlets', async () => {
    const { service } = build()

    await expect(service.list('id')).resolves.toHaveLength(1)
  })

  it('returns the detail for a known slug', async () => {
    const { service, findActiveBySlug } = build()

    const dto = await service.getBySlug('a', 'id')

    expect(dto.serviceAreas).toEqual([])
    expect(findActiveBySlug).toHaveBeenCalledWith('a')
  })

  it('throws NotFoundError for an unknown or inactive slug', async () => {
    const { service } = build({ findActiveBySlug: vi.fn().mockResolvedValue(null) })

    await expect(service.getBySlug('missing', 'id')).rejects.toBeInstanceOf(NotFoundError)
  })

  it('returns null when there is no primary outlet', async () => {
    const { service } = build({ findPrimary: vi.fn().mockResolvedValue(null) })

    await expect(service.getPrimary('id')).resolves.toBeNull()
  })
})
