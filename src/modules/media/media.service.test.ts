import { pino } from 'pino'
import { describe, expect, it, vi } from 'vitest'
import type { DbTransaction, TransactionRunner } from '../../core/db/transaction.js'
import { ConflictError, NotFoundError, ValidationError } from '../../core/errors/app-error.js'
import { createFakeStorage, storedResource } from '../../../tests/helpers/fake-storage.js'
import { MediaNotConfiguredError } from './media.errors.js'
import type { MediaAdminRow, MediaRepository, MediaUsage } from './media.repository.js'
import { ALLOWED_FORMATS, MAX_BYTES, createMediaService } from './media.service.js'

const TX = { marker: 'tx' } as unknown as DbTransaction
const ACTOR = { id: 'admin-1', ipHash: 'h'.repeat(64) }
const NOW = new Date('2026-10-21T03:00:00.000Z')

function row(overrides: Partial<MediaAdminRow> = {}): MediaAdminRow {
  return {
    id: 'media-1',
    publicId: 'jesi-laundry/abc123',
    url: 'https://res.cloudinary.com/fake-cloud/image/upload/v1/jesi-laundry/abc123.jpg',
    width: 1200,
    height: 800,
    format: 'jpg',
    bytes: 123_456,
    altText: null,
    createdAt: NOW,
    updatedAt: NOW,
    uploadedBy: { id: 'admin-1', name: 'Owner' },
    _count: {
      businessLogos: 0,
      businessOgImages: 0,
      outlets: 0,
      services: 0,
      testimonials: 0,
      galleryItems: 0,
      promotions: 0,
      articles: 0,
    },
    ...overrides,
  }
}

function setup(
  options: {
    assets?: Parameters<typeof createFakeStorage>[0]
    deleteFails?: boolean
    storage?: 'configured' | 'missing'
    registered?: boolean
    usages?: MediaUsage[]
    existing?: MediaAdminRow | null
  } = {},
) {
  const fake = createFakeStorage(options.assets ?? [storedResource()], {
    deleteFails: options.deleteFails,
  })
  const create = vi.fn((data: { publicId: string; altText?: string | null }) =>
    Promise.resolve(row({ publicId: data.publicId, altText: data.altText ?? null })),
  )
  const updateAltText = vi.fn((_id: string, altText: string | null) =>
    Promise.resolve(row({ altText })),
  )
  const remove = vi.fn().mockResolvedValue(undefined)
  const findById = vi
    .fn()
    .mockResolvedValue(options.existing === undefined ? row() : options.existing)
  const findUsages = vi.fn().mockResolvedValue(options.usages ?? [])
  const findPage = vi.fn().mockResolvedValue({ items: [row()], total: 1 })
  const publicIdExists = vi.fn().mockResolvedValue(options.registered ?? false)
  const repository = {
    findPage,
    findById,
    publicIdExists,
    create,
    updateAltText,
    delete: remove,
    findUsages,
  } as unknown as MediaRepository
  const record = vi.fn().mockResolvedValue(undefined)
  const transaction = vi.fn()
  const runTransaction: TransactionRunner = (work) => {
    transaction()
    return work(TX)
  }
  const warn = vi.fn()
  const error = vi.fn()
  const logger = Object.assign(pino({ level: 'silent' }), { warn, error })
  const service = createMediaService({
    repository,
    storage: options.storage === 'missing' ? null : fake.storage,
    audit: { record },
    transaction: runTransaction,
    logger,
  })
  return {
    service,
    fake,
    create,
    updateAltText,
    remove,
    findUsages,
    findPage,
    publicIdExists,
    record,
    warn,
    error,
  }
}

const PUBLIC_ID = 'jesi-laundry/abc123'

describe('media service: sign', () => {
  it('returns the storage signature', () => {
    const { service, fake } = setup()

    expect(service.sign()).toEqual(fake.signUpload.mock.results[0]?.value)
  })

  it('reports a clear error when Cloudinary is not configured', () => {
    expect(() => setup({ storage: 'missing' }).service.sign()).toThrowError(MediaNotConfiguredError)
  })
})

describe('media service: register', () => {
  it('stores what Cloudinary reports, normalizes the format, and audits the creation', async () => {
    const { service, create, record } = setup({
      assets: [storedResource({ format: 'JPG', width: 640, height: 480, bytes: 2000 })],
    })

    const dto = await service.register(ACTOR, { publicId: PUBLIC_ID, altText: 'Toko depan' })

    expect(create).toHaveBeenCalledWith(
      {
        publicId: PUBLIC_ID,
        url: 'https://res.cloudinary.com/fake-cloud/image/upload/v1/jesi-laundry/abc123.jpg',
        width: 640,
        height: 480,
        format: 'jpg',
        bytes: 2000,
        altText: 'Toko depan',
        uploadedById: 'admin-1',
      },
      TX,
    )
    expect(dto.altText).toBe('Toko depan')
    expect(record).toHaveBeenCalledWith(
      {
        adminUserId: 'admin-1',
        action: 'CREATE',
        entityType: 'media_asset',
        entityId: 'media-1',
        metadata: { publicId: PUBLIC_ID, format: 'jpg', bytes: 123_456 },
        ipHash: ACTOR.ipHash,
      },
      TX,
    )
  })

  it('defaults the alt text to null', async () => {
    const { service, create } = setup()

    await service.register(ACTOR, { publicId: PUBLIC_ID })

    expect(create.mock.calls[0]?.[0]).toMatchObject({ altText: null })
  })

  it.each(ALLOWED_FORMATS)('accepts the %s format', async (format) => {
    const { service } = setup({ assets: [storedResource({ format })] })

    await expect(service.register(ACTOR, { publicId: PUBLIC_ID })).resolves.toBeDefined()
  })

  it('accepts exactly 5 MiB', async () => {
    const { service } = setup({ assets: [storedResource({ bytes: MAX_BYTES })] })

    await expect(service.register(ACTOR, { publicId: PUBLIC_ID })).resolves.toBeDefined()
  })

  describe('rejections', () => {
    const rejectedCases: [string, Parameters<typeof storedResource>[0]][] = [
      ['a gif', { format: 'gif' }],
      ['an svg', { format: 'svg' }],
      ['a pdf', { format: 'pdf' }],
      ['an image over 5 MiB', { bytes: MAX_BYTES + 1 }],
      ['a video resource', { resourceType: 'video' }],
      ['a non-upload delivery type', { type: 'private' }],
      ['an image without width', { width: 0 }],
      ['an image without height', { height: 0 }],
    ]

    it.each(rejectedCases)(
      'rejects %s with 400 on publicId, and removes it from Cloudinary',
      async (_case, override) => {
        const { service, fake, create, record } = setup({ assets: [storedResource(override)] })

        const error = await service
          .register(ACTOR, { publicId: PUBLIC_ID })
          .catch((caught: unknown) => caught)

        expect(error).toBeInstanceOf(ValidationError)
        expect((error as ValidationError).details).toEqual([
          { path: 'body.publicId', message: expect.any(String) as string, code: 'custom' },
        ])
        expect(fake.deleteResource).toHaveBeenCalledExactlyOnceWith(PUBLIC_ID)
        expect(create).not.toHaveBeenCalled()
        expect(record).not.toHaveBeenCalled()
      },
    )

    it('answers 400 when Cloudinary does not know the asset, and deletes nothing', async () => {
      const { service, fake } = setup({ assets: [] })

      await expect(service.register(ACTOR, { publicId: PUBLIC_ID })).rejects.toBeInstanceOf(
        ValidationError,
      )
      expect(fake.deleteResource).not.toHaveBeenCalled()
    })

    it('answers 409 for an asset that is already registered, without contacting Cloudinary', async () => {
      const { service, fake } = setup({ registered: true })

      await expect(service.register(ACTOR, { publicId: PUBLIC_ID })).rejects.toBeInstanceOf(
        ConflictError,
      )
      expect(fake.getResource).not.toHaveBeenCalled()
      expect(fake.deleteResource).not.toHaveBeenCalled()
    })

    it('still answers 400 when cleaning up the rejected upload fails (and logs it)', async () => {
      const { service, warn } = setup({
        assets: [storedResource({ format: 'gif' })],
        deleteFails: true,
      })

      await expect(service.register(ACTOR, { publicId: PUBLIC_ID })).rejects.toBeInstanceOf(
        ValidationError,
      )
      expect(warn).toHaveBeenCalledOnce()
    })

    it('reports a clear error when Cloudinary is not configured', async () => {
      const { service } = setup({ storage: 'missing' })

      await expect(service.register(ACTOR, { publicId: PUBLIC_ID })).rejects.toBeInstanceOf(
        MediaNotConfiguredError,
      )
    })
  })
})

describe('media service: list and alt text', () => {
  it('lists with skip and take and counts usages from every reference', async () => {
    const { service, findPage } = setup()
    findPage.mockResolvedValue({
      items: [
        row({
          _count: {
            businessLogos: 1,
            businessOgImages: 1,
            outlets: 2,
            services: 3,
            testimonials: 0,
            galleryItems: 4,
            promotions: 0,
            articles: 1,
          },
        }),
      ],
      total: 1,
    })

    const { items, total } = await service.list({ q: 'toko', page: 3, pageSize: 10 })

    expect(findPage).toHaveBeenCalledWith({ q: 'toko', skip: 20, take: 10 })
    expect(total).toBe(1)
    expect(items[0]?.usageCount).toBe(12)
    expect(items[0]?.uploadedBy).toEqual({ id: 'admin-1', name: 'Owner' })
  })

  it('updates the alt text and audits only the field name', async () => {
    const { service, updateAltText, record } = setup()

    const dto = await service.updateAltText(ACTOR, 'media-1', 'Teks baru')

    expect(updateAltText).toHaveBeenCalledWith('media-1', 'Teks baru', TX)
    expect(dto.altText).toBe('Teks baru')
    expect(record).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'UPDATE', metadata: { fields: ['altText'] } }),
      TX,
    )
    expect(JSON.stringify(record.mock.calls)).not.toContain('Teks baru')
  })

  it('clears the alt text with null and answers 404 for a missing asset', async () => {
    const { service, updateAltText } = setup()
    const missing = setup({ existing: null })

    await service.updateAltText(ACTOR, 'media-1', null)

    expect(updateAltText).toHaveBeenCalledWith('media-1', null, TX)
    await expect(missing.service.updateAltText(ACTOR, 'x', 'a')).rejects.toBeInstanceOf(
      NotFoundError,
    )
    expect(missing.updateAltText).not.toHaveBeenCalled()
  })
})

describe('media service: remove', () => {
  const usage = (type: MediaUsage['type'], id = 'u1'): MediaUsage => ({ type, id, name: 'Name' })

  it('deletes the row and audit first, then the file, and never lists usages for an unused asset', async () => {
    const { service, remove, record, fake } = setup()
    const order: string[] = []
    remove.mockImplementation(() => {
      order.push('row')
      return Promise.resolve()
    })
    fake.deleteResource.mockImplementation(() => {
      order.push('file')
      return Promise.resolve()
    })

    await service.remove(ACTOR, 'media-1')

    expect(order).toEqual(['row', 'file'])
    expect(remove).toHaveBeenCalledWith('media-1', TX)
    expect(fake.deleteResource).toHaveBeenCalledWith(PUBLIC_ID)
    expect(record).toHaveBeenCalledWith(
      {
        adminUserId: 'admin-1',
        action: 'DELETE',
        entityType: 'media_asset',
        entityId: 'media-1',
        metadata: { publicId: PUBLIC_ID },
        ipHash: ACTOR.ipHash,
      },
      TX,
    )
  })

  it('refuses with 409 and the list of usages, deleting nothing anywhere', async () => {
    const usages = [usage('service_image'), usage('gallery_item', 'g1')]
    const { service, remove, record, fake } = setup({ usages })

    const error = await service.remove(ACTOR, 'media-1').catch((caught: unknown) => caught)

    expect(error).toBeInstanceOf(ConflictError)
    expect((error as ConflictError).details).toEqual(usages)
    expect(remove).not.toHaveBeenCalled()
    expect(record).not.toHaveBeenCalled()
    expect(fake.deleteResource).not.toHaveBeenCalled()
  })

  it('answers 404 for a missing asset', async () => {
    const { service, fake } = setup({ existing: null })

    await expect(service.remove(ACTOR, 'missing')).rejects.toBeInstanceOf(NotFoundError)
    expect(fake.deleteResource).not.toHaveBeenCalled()
  })

  it('succeeds and logs an orphan when the Cloudinary delete fails after the row is gone', async () => {
    const { service, remove, error } = setup({ deleteFails: true })

    await expect(service.remove(ACTOR, 'media-1')).resolves.toBeUndefined()

    expect(remove).toHaveBeenCalled()
    expect(error).toHaveBeenCalledWith(
      expect.objectContaining({ publicId: PUBLIC_ID }),
      expect.stringContaining('Orphaned'),
    )
  })

  it('removes the row and warns when Cloudinary is not configured', async () => {
    const { service, remove, warn } = setup({ storage: 'missing' })

    await expect(service.remove(ACTOR, 'media-1')).resolves.toBeUndefined()

    expect(remove).toHaveBeenCalled()
    expect(warn).toHaveBeenCalledWith(
      { publicId: PUBLIC_ID },
      expect.stringContaining('not configured'),
    )
  })
})
