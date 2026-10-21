import { describe, expect, it, vi } from 'vitest'
import type { DbTransaction, TransactionRunner } from '../../core/db/transaction.js'
import { ConflictError, NotFoundError, ValidationError } from '../../core/errors/app-error.js'
import type {
  OutletAdminDetailRow,
  OutletAdminRow,
  OutletsAdminRepository,
  ServiceAreaRow,
} from './outlets.admin.repository.js'
import { createOutletsAdminService } from './outlets.admin.service.js'

const TX = { marker: 'tx' } as unknown as DbTransaction
const ACTOR = { id: 'owner-1', ipHash: 'h'.repeat(64) }
const NOW = new Date('2026-10-21T03:00:00.000Z')
const uuid = (n: number) => `0192f3a4-5b6c-7d8e-9f01-${String(n).padStart(12, '0')}`

function outlet(overrides: Partial<OutletAdminRow> = {}): OutletAdminRow {
  return {
    id: uuid(1),
    name: 'Jesi Laundry Pusat',
    slug: 'jesi-laundry-pusat',
    addressLine: 'Jl. Contoh No. 1',
    village: null,
    district: 'Kecamatan Contoh',
    city: 'Jakarta',
    province: 'DKI Jakarta',
    postalCode: null,
    latitude: -6.2,
    longitude: 106.8,
    googlePlaceId: null,
    googleMapsUrl: null,
    phone: null,
    whatsappNumber: null,
    photoId: null,
    isPrimary: false,
    isActive: true,
    sortOrder: 1,
    createdAt: NOW,
    updatedAt: NOW,
    photo: null,
    ...overrides,
  }
}

function area(overrides: Partial<ServiceAreaRow> = {}): ServiceAreaRow {
  return {
    id: uuid(50),
    outletId: uuid(1),
    name: 'Kelurahan A',
    deliveryFee: 5000,
    freeDeliveryMinOrder: null,
    isActive: true,
    sortOrder: 1,
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  }
}

interface Options {
  outlets?: OutletAdminRow[]
  areas?: ServiceAreaRow[]
  takenSlugs?: string[]
  hasPrimary?: boolean
}

function setup(options: Options = {}) {
  const outlets = new Map((options.outlets ?? [outlet()]).map((row) => [row.id, row]))
  const areas = new Map((options.areas ?? []).map((row) => [row.id, row]))
  const takenSlugs = new Set(options.takenSlugs ?? [])
  const calls: string[] = []

  const repository = {
    findPage: vi.fn().mockResolvedValue({ items: [...outlets.values()], total: outlets.size }),
    findSummary: vi.fn((id: string) => Promise.resolve(outlets.get(id) ?? null)),
    findDetail: vi.fn((id: string) => {
      const row = outlets.get(id)
      const detail: OutletAdminDetailRow | null =
        row === undefined
          ? null
          : {
              ...row,
              operatingHours: [
                { dayOfWeek: 1, isClosed: false, opensAtMinute: 420, closesAtMinute: 1260 },
              ],
              serviceAreas: [...areas.values()].filter((entry) => entry.outletId === id),
            }
      return Promise.resolve(detail)
    }),
    slugTaken: vi.fn((slug: string, exceptId?: string) =>
      Promise.resolve(
        takenSlugs.has(slug) ||
          [...outlets.values()].some((row) => row.slug === slug && row.id !== exceptId),
      ),
    ),
    hasPrimary: vi.fn().mockResolvedValue(options.hasPrimary ?? false),
    nextSortOrder: vi.fn().mockResolvedValue(7),
    create: vi.fn((data: Partial<OutletAdminRow>) =>
      Promise.resolve(outlet({ id: uuid(9), ...data })),
    ),
    update: vi.fn((id: string, data: Partial<OutletAdminRow>) => {
      calls.push('update')
      return Promise.resolve({ ...(outlets.get(id) as OutletAdminRow), ...data })
    }),
    delete: vi.fn().mockResolvedValue(undefined),
    clearPrimary: vi.fn(() => {
      calls.push('clearPrimary')
      return Promise.resolve()
    }),
    markPrimary: vi.fn(() => {
      calls.push('markPrimary')
      return Promise.resolve()
    }),
    replaceHours: vi.fn().mockResolvedValue(undefined),
    findExistingIds: vi.fn((ids: readonly string[]) =>
      Promise.resolve(ids.filter((id) => outlets.has(id))),
    ),
    setSortOrder: vi.fn((_id: string, _order: number) => Promise.resolve()),
    findAreas: vi.fn((outletId: string) =>
      Promise.resolve([...areas.values()].filter((row) => row.outletId === outletId)),
    ),
    findArea: vi.fn((id: string) => Promise.resolve(areas.get(id) ?? null)),
    areaNameTaken: vi.fn((outletId: string, name: string, exceptId?: string) =>
      Promise.resolve(
        [...areas.values()].some(
          (row) => row.outletId === outletId && row.name === name && row.id !== exceptId,
        ),
      ),
    ),
    nextAreaSortOrder: vi.fn().mockResolvedValue(4),
    createArea: vi.fn((outletId: string, data: Partial<ServiceAreaRow>) =>
      Promise.resolve(area({ id: uuid(60), outletId, ...data })),
    ),
    updateArea: vi.fn((id: string, data: Partial<ServiceAreaRow>) =>
      Promise.resolve({ ...(areas.get(id) as ServiceAreaRow), ...data }),
    ),
    deleteArea: vi.fn().mockResolvedValue(undefined),
    findAreaIdsOfOutlet: vi.fn((outletId: string, ids: readonly string[]) =>
      Promise.resolve(ids.filter((id) => areas.get(id)?.outletId === outletId)),
    ),
    setAreaSortOrder: vi.fn((_id: string, _order: number) => Promise.resolve()),
  }
  const record = vi.fn().mockResolvedValue(undefined)
  const assertMediaExists = vi.fn().mockResolvedValue(undefined)
  const transaction = vi.fn()
  const runTransaction: TransactionRunner = (work) => {
    transaction()
    return work(TX)
  }
  const service = createOutletsAdminService({
    repository: repository as unknown as OutletsAdminRepository,
    audit: { record },
    transaction: runTransaction,
    assertMediaExists,
  })
  return { service, repository, record, assertMediaExists, transaction, calls }
}

const input = {
  name: 'Jesi Laundry Cabang',
  addressLine: 'Jl. Baru 2',
  district: 'Kecamatan Baru',
  city: 'Bandung',
  province: 'Jawa Barat',
  latitude: -6.9,
  longitude: 107.6,
  isActive: true,
}

describe('outlets admin service: create', () => {
  it('generates a slug from the name and appends the sort order', async () => {
    const { service, repository } = setup({ outlets: [] })

    await service.create(ACTOR, input)

    expect(repository.create).toHaveBeenCalledWith(
      expect.objectContaining({ slug: 'jesi-laundry-cabang', sortOrder: 7 }),
      TX,
    )
  })

  it('adds a numeric suffix when the generated slug is taken', async () => {
    const { service, repository } = setup({
      takenSlugs: ['jesi-laundry-cabang', 'jesi-laundry-cabang-2'],
    })

    await service.create(ACTOR, input)

    expect(repository.create).toHaveBeenCalledWith(
      expect.objectContaining({ slug: 'jesi-laundry-cabang-3' }),
      TX,
    )
  })

  it('answers 409 when a supplied slug is taken, and keeps a free supplied slug as is', async () => {
    const taken = setup({ takenSlugs: ['pusat'] })
    const free = setup()

    await expect(taken.service.create(ACTOR, { ...input, slug: 'pusat' })).rejects.toBeInstanceOf(
      ConflictError,
    )
    expect(taken.repository.create).not.toHaveBeenCalled()
    await free.service.create(ACTOR, { ...input, slug: 'cabang-bandung' })
    expect(free.repository.create).toHaveBeenCalledWith(
      expect.objectContaining({ slug: 'cabang-bandung' }),
      TX,
    )
  })

  it('refuses a name that cannot produce a slug', async () => {
    const { service, repository } = setup()

    const error = await service
      .create(ACTOR, { ...input, name: '!!!' })
      .catch((caught: unknown) => caught)

    expect(error).toBeInstanceOf(ValidationError)
    expect((error as ValidationError).details).toEqual([
      expect.objectContaining({ path: 'body.name' }),
    ])
    expect(repository.create).not.toHaveBeenCalled()
  })

  describe('primary outlet', () => {
    it('makes the first active outlet primary', async () => {
      const { service, repository } = setup({ hasPrimary: false })

      const { data } = await service.create(ACTOR, input)

      expect(repository.create).toHaveBeenCalledWith(
        expect.objectContaining({ isPrimary: true }),
        TX,
      )
      expect(data.isPrimary).toBe(true)
    })

    it('does not touch an existing primary', async () => {
      const { service, repository } = setup({ hasPrimary: true })

      await service.create(ACTOR, input)

      expect(repository.create).toHaveBeenCalledWith(
        expect.objectContaining({ isPrimary: false }),
        TX,
      )
    })

    it('never makes an inactive outlet primary', async () => {
      const { service, repository } = setup({ hasPrimary: false })

      await service.create(ACTOR, { ...input, isActive: false })

      expect(repository.create).toHaveBeenCalledWith(
        expect.objectContaining({ isPrimary: false }),
        TX,
      )
    })
  })

  it('warns, but still saves, for coordinates outside Indonesia', async () => {
    const { service, repository } = setup()

    const outside = await service.create(ACTOR, { ...input, latitude: 51.5, longitude: -0.12 })
    const inside = await service.create(ACTOR, input)

    expect(repository.create).toHaveBeenCalledTimes(2)
    expect(outside.warnings).toEqual([expect.objectContaining({ field: 'latitude,longitude' })])
    expect(inside.warnings).toEqual([])
  })

  it('checks the photo, then audits field names (never values)', async () => {
    const { service, assertMediaExists, record } = setup()

    await service.create(ACTOR, { ...input, photoId: uuid(77), phone: '+62215550123' })

    expect(assertMediaExists).toHaveBeenCalledWith({ photoId: uuid(77) })
    const audited = record.mock.calls[0]?.[0] as {
      action: string
      entityType: string
      entityId: string
      metadata: { fields: string[] }
    }
    expect(audited).toMatchObject({ action: 'CREATE', entityType: 'outlet', entityId: uuid(9) })
    expect(audited.metadata.fields).toEqual(expect.arrayContaining(['name', 'photoId', 'phone']))
    expect(JSON.stringify(record.mock.calls)).not.toContain('+62215550123')
    expect(JSON.stringify(record.mock.calls)).not.toContain('Jl. Baru')
  })

  it('does not write anything when the photo does not exist', async () => {
    const { service, assertMediaExists, repository } = setup()
    assertMediaExists.mockRejectedValue(new ValidationError([{ path: 'body.photoId' }]))

    await expect(service.create(ACTOR, { ...input, photoId: uuid(77) })).rejects.toBeInstanceOf(
      ValidationError,
    )
    expect(repository.create).not.toHaveBeenCalled()
  })
})

describe('outlets admin service: update', () => {
  it('writes only the sent fields and audits their names', async () => {
    const { service, repository, record } = setup()

    await service.update(ACTOR, uuid(1), { city: 'Bandung', phone: null })

    expect(repository.update).toHaveBeenCalledWith(uuid(1), { city: 'Bandung', phone: null }, TX)
    expect(record).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'UPDATE',
        entityId: uuid(1),
        metadata: { fields: ['city', 'phone'] },
      }),
      TX,
    )
  })

  it('answers 404 for a missing outlet', async () => {
    const { service, repository } = setup()

    await expect(service.update(ACTOR, uuid(404), { city: 'X' })).rejects.toBeInstanceOf(
      NotFoundError,
    )
    expect(repository.update).not.toHaveBeenCalled()
  })

  it('refuses to deactivate the primary outlet, but allows it for others', async () => {
    const { service, repository } = setup({
      outlets: [outlet({ isPrimary: true }), outlet({ id: uuid(2), slug: 'cabang' })],
    })

    await expect(service.update(ACTOR, uuid(1), { isActive: false })).rejects.toBeInstanceOf(
      ConflictError,
    )
    expect(repository.update).not.toHaveBeenCalled()
    await service.update(ACTOR, uuid(2), { isActive: false })
    expect(repository.update).toHaveBeenCalledOnce()
  })

  it('allows reactivation and other edits of the primary outlet', async () => {
    const { service } = setup({ outlets: [outlet({ isPrimary: true })] })

    await expect(
      service.update(ACTOR, uuid(1), { isActive: true, name: 'Baru' }),
    ).resolves.toBeDefined()
  })

  it('answers 409 for a slug used by another outlet, but not for keeping its own slug', async () => {
    const { service } = setup({ outlets: [outlet(), outlet({ id: uuid(2), slug: 'cabang' })] })

    await expect(service.update(ACTOR, uuid(1), { slug: 'cabang' })).rejects.toBeInstanceOf(
      ConflictError,
    )
    await expect(
      service.update(ACTOR, uuid(1), { slug: 'jesi-laundry-pusat' }),
    ).resolves.toBeDefined()
  })

  it('warns only when the coordinates were changed to a place outside Indonesia', async () => {
    const { service } = setup()

    const moved = await service.update(ACTOR, uuid(1), { latitude: 51.5 })
    const renamed = await service.update(ACTOR, uuid(1), { name: 'Baru' })

    expect(moved.warnings).toHaveLength(1)
    expect(renamed.warnings).toEqual([])
  })
})

describe('outlets admin service: delete and set-primary', () => {
  it('deletes a non-primary outlet and audits it', async () => {
    const { service, repository, record } = setup()

    await service.remove(ACTOR, uuid(1))

    expect(repository.delete).toHaveBeenCalledWith(uuid(1), TX)
    expect(record).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'DELETE',
        entityId: uuid(1),
        metadata: { slug: 'jesi-laundry-pusat' },
      }),
      TX,
    )
  })

  it('refuses to delete the primary outlet and answers 404 for a missing one', async () => {
    const { service, repository } = setup({ outlets: [outlet({ isPrimary: true })] })

    await expect(service.remove(ACTOR, uuid(1))).rejects.toBeInstanceOf(ConflictError)
    await expect(service.remove(ACTOR, uuid(404))).rejects.toBeInstanceOf(NotFoundError)
    expect(repository.delete).not.toHaveBeenCalled()
  })

  it('clears the old primary before marking the new one, in one transaction, and audits it', async () => {
    const { service, calls, record, transaction } = setup({
      outlets: [outlet({ id: uuid(1), isPrimary: true }), outlet({ id: uuid(2), slug: 'cabang' })],
    })

    const dto = await service.setPrimary(ACTOR, uuid(2))

    expect(calls).toEqual(['clearPrimary', 'markPrimary'])
    expect(transaction).toHaveBeenCalledOnce()
    expect(dto).toMatchObject({ id: uuid(2), isPrimary: true })
    expect(record).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'UPDATE',
        entityId: uuid(2),
        metadata: { fields: ['isPrimary'] },
      }),
      TX,
    )
  })

  it('does nothing (and audits nothing) when the outlet is already primary', async () => {
    const { service, calls, record } = setup({ outlets: [outlet({ isPrimary: true })] })

    await service.setPrimary(ACTOR, uuid(1))

    expect(calls).toEqual([])
    expect(record).not.toHaveBeenCalled()
  })

  it('refuses an inactive outlet and answers 404 for a missing one', async () => {
    const { service, calls } = setup({ outlets: [outlet({ isActive: false })] })

    await expect(service.setPrimary(ACTOR, uuid(1))).rejects.toBeInstanceOf(ConflictError)
    await expect(service.setPrimary(ACTOR, uuid(404))).rejects.toBeInstanceOf(NotFoundError)
    expect(calls).toEqual([])
  })
})

describe('outlets admin service: operating hours', () => {
  const hours = {
    hours: Array.from({ length: 7 }, (_v, index) => ({
      dayOfWeek: index + 1,
      isClosed: false as const,
      opensAtMinute: 420,
      closesAtMinute: 1260,
    })),
  }

  it('replaces the hours, audits the change, and returns the outlet with its hours', async () => {
    const { service, repository, record } = setup()

    const dto = await service.replaceOperatingHours(ACTOR, uuid(1), hours)

    expect(repository.replaceHours).toHaveBeenCalledWith(uuid(1), hours.hours, TX)
    expect(dto.operatingHours).toEqual([
      { dayOfWeek: 1, isClosed: false, opensAt: '07:00', closesAt: '21:00' },
    ])
    expect(record).toHaveBeenCalledWith(
      expect.objectContaining({ entityType: 'outlet', metadata: { fields: ['operatingHours'] } }),
      TX,
    )
  })

  it('answers 404 for a missing outlet without writing', async () => {
    const { service, repository } = setup()

    await expect(service.replaceOperatingHours(ACTOR, uuid(404), hours)).rejects.toBeInstanceOf(
      NotFoundError,
    )
    expect(repository.replaceHours).not.toHaveBeenCalled()
  })
})

describe('outlets admin service: reorder', () => {
  it('sets sortOrder 1..n in the given order and audits the count', async () => {
    const { service, repository, record } = setup({
      outlets: [
        outlet({ id: uuid(1) }),
        outlet({ id: uuid(2), slug: 'b' }),
        outlet({ id: uuid(3), slug: 'c' }),
      ],
    })

    await service.reorder(ACTOR, [uuid(3), uuid(1), uuid(2)])

    expect(repository.setSortOrder.mock.calls.map(([id, order]) => [id, order])).toEqual([
      [uuid(3), 1],
      [uuid(1), 2],
      [uuid(2), 3],
    ])
    expect(record).toHaveBeenCalledWith(
      expect.objectContaining({ metadata: { fields: ['sortOrder'], count: 3 } }),
      TX,
    )
  })

  it('refuses unknown ids and changes nothing', async () => {
    const { service, repository } = setup()

    const error = await service
      .reorder(ACTOR, [uuid(1), uuid(404)])
      .catch((caught: unknown) => caught)

    expect(error).toBeInstanceOf(ValidationError)
    expect(repository.setSortOrder).not.toHaveBeenCalled()
  })
})

describe('outlets admin service: service areas', () => {
  it('lists the areas of an outlet and answers 404 for a missing outlet', async () => {
    const { service } = setup({ areas: [area()] })

    await expect(service.listAreas(uuid(1))).resolves.toHaveLength(1)
    await expect(service.listAreas(uuid(404))).rejects.toBeInstanceOf(NotFoundError)
  })

  it('creates an area at the end of the list and audits it', async () => {
    const { service, repository, record } = setup()

    const dto = await service.createArea(ACTOR, uuid(1), {
      name: 'Kelurahan B',
      deliveryFee: 8000,
      isActive: true,
    })

    expect(repository.createArea).toHaveBeenCalledWith(
      uuid(1),
      { name: 'Kelurahan B', deliveryFee: 8000, isActive: true, sortOrder: 4 },
      TX,
    )
    expect(dto.name).toBe('Kelurahan B')
    expect(record).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'CREATE',
        entityType: 'service_area',
        metadata: expect.objectContaining({ outletId: uuid(1) }) as unknown,
      }),
      TX,
    )
  })

  it('answers 409 for a duplicate name in the same outlet, 404 for a missing outlet', async () => {
    const { service, repository } = setup({ areas: [area()] })

    await expect(
      service.createArea(ACTOR, uuid(1), { name: 'Kelurahan A', deliveryFee: 0, isActive: true }),
    ).rejects.toBeInstanceOf(ConflictError)
    await expect(
      service.createArea(ACTOR, uuid(404), { name: 'Baru', deliveryFee: 0, isActive: true }),
    ).rejects.toBeInstanceOf(NotFoundError)
    expect(repository.createArea).not.toHaveBeenCalled()
  })

  it("updates an area, allows keeping its own name, and refuses another area's name", async () => {
    const { service, repository } = setup({
      areas: [area(), area({ id: uuid(51), name: 'Kelurahan B' })],
    })

    await service.updateArea(ACTOR, uuid(50), { name: 'Kelurahan A', deliveryFee: 9000 })
    await expect(
      service.updateArea(ACTOR, uuid(50), { name: 'Kelurahan B' }),
    ).rejects.toBeInstanceOf(ConflictError)

    expect(repository.updateArea).toHaveBeenCalledTimes(1)
  })

  it('answers 404 for a missing area on update and delete, and deletes an existing one', async () => {
    const { service, repository, record } = setup({ areas: [area()] })

    await expect(service.updateArea(ACTOR, uuid(404), { name: 'X' })).rejects.toBeInstanceOf(
      NotFoundError,
    )
    await expect(service.removeArea(ACTOR, uuid(404))).rejects.toBeInstanceOf(NotFoundError)
    await service.removeArea(ACTOR, uuid(50))

    expect(repository.deleteArea).toHaveBeenCalledOnce()
    expect(record).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'DELETE', entityType: 'service_area' }),
      TX,
    )
  })

  it('reorders only areas of the given outlet and refuses others', async () => {
    const { service, repository } = setup({
      outlets: [outlet({ id: uuid(1) }), outlet({ id: uuid(2), slug: 'b' })],
      areas: [
        area({ id: uuid(50) }),
        area({ id: uuid(51), name: 'B' }),
        area({ id: uuid(52), name: 'Other', outletId: uuid(2) }),
      ],
    })

    await service.reorderAreas(ACTOR, uuid(1), [uuid(51), uuid(50)])
    expect(repository.setAreaSortOrder.mock.calls.map(([id, order]) => [id, order])).toEqual([
      [uuid(51), 1],
      [uuid(50), 2],
    ])
    repository.setAreaSortOrder.mockClear()

    await expect(service.reorderAreas(ACTOR, uuid(1), [uuid(50), uuid(52)])).rejects.toBeInstanceOf(
      ValidationError,
    )
    await expect(service.reorderAreas(ACTOR, uuid(404), [uuid(50)])).rejects.toBeInstanceOf(
      NotFoundError,
    )
    expect(repository.setAreaSortOrder).not.toHaveBeenCalled()
  })
})
