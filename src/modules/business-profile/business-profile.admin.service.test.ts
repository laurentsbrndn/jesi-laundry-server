import { describe, expect, it, vi } from 'vitest'
import type { DbTransaction, TransactionRunner } from '../../core/db/transaction.js'
import { NotFoundError, ValidationError } from '../../core/errors/app-error.js'
import type {
  BusinessProfileAdminRepository,
  BusinessProfileAdminRow,
} from './business-profile.admin.repository.js'
import { createBusinessProfileAdminService } from './business-profile.admin.service.js'

const TX = { marker: 'tx' } as unknown as DbTransaction
const ACTOR = { id: 'owner-1', ipHash: 'h'.repeat(64) }
const NOW = new Date('2026-10-21T03:00:00.000Z')

function profile(overrides: Partial<BusinessProfileAdminRow> = {}): BusinessProfileAdminRow {
  return {
    name: 'Jesi Laundry',
    legalName: null,
    translations: [
      {
        locale: 'id',
        tagline: null,
        about: null,
        whatsappGreeting: null,
        metaTitle: null,
        metaDescription: null,
      },
    ],
    whatsappNumber: '+6281200000000',
    phone: null,
    email: null,
    instagramUrl: null,
    tiktokUrl: null,
    facebookUrl: null,
    googleBusinessUrl: null,
    foundedYear: null,
    timezone: 'Asia/Jakarta',
    logoId: null,
    ogImageId: null,
    updatedAt: NOW,
    logo: null,
    ogImage: null,
    ...overrides,
  }
}

function setup(
  existing: BusinessProfileAdminRow | null = profile(),
  options: { missingMedia?: boolean } = {},
) {
  const find = vi.fn().mockResolvedValue(existing)
  const create = vi.fn((data: { name: string }) => Promise.resolve(profile({ name: data.name })))
  const update = vi.fn((data: Partial<BusinessProfileAdminRow>, _translations?: unknown) =>
    Promise.resolve(profile({ ...existing, ...data })),
  )
  const deleteTranslation = vi.fn().mockResolvedValue(1)
  const record = vi.fn().mockResolvedValue(undefined)
  const assertMediaExists = vi.fn(() =>
    options.missingMedia === true
      ? Promise.reject(new ValidationError([{ path: 'body.logoId' }]))
      : Promise.resolve(),
  )
  const transaction = vi.fn()
  const runTransaction: TransactionRunner = (work) => {
    transaction()
    return work(TX)
  }
  const service = createBusinessProfileAdminService({
    repository: {
      find,
      create,
      update,
      deleteTranslation,
    } as unknown as BusinessProfileAdminRepository,
    audit: { record },
    transaction: runTransaction,
    assertMediaExists,
  })
  return {
    service,
    find,
    create,
    update,
    deleteTranslation,
    record,
    assertMediaExists,
    transaction,
  }
}

describe('business profile admin service', () => {
  it('returns the profile, or 404 when it does not exist', async () => {
    await expect(setup().service.get()).resolves.toMatchObject({
      name: 'Jesi Laundry',
      timezone: 'Asia/Jakarta',
    })
    await expect(setup(null).service.get()).rejects.toBeInstanceOf(NotFoundError)
  })

  it('writes only the fields that were sent and audits their names without values', async () => {
    const { service, update, record } = setup()

    await service.update(ACTOR, {
      translations: { en: { tagline: 'Clean and fresh' } },
      phone: null,
    })

    expect(update).toHaveBeenCalledWith({ phone: null }, { en: { tagline: 'Clean and fresh' } }, TX)
    expect(record).toHaveBeenCalledWith(
      {
        adminUserId: 'owner-1',
        action: 'UPDATE',
        entityType: 'business_profile',
        entityId: '1',
        metadata: { fields: ['phone'], locales: ['en'] },
        ipHash: ACTOR.ipHash,
      },
      TX,
    )
    expect(JSON.stringify(record.mock.calls)).not.toContain('Clean')
  })

  it('creates the profile on the first call when name and WhatsApp number are given', async () => {
    const { service, create, update, record } = setup(null)

    await service.update(ACTOR, {
      name: 'Jesi Laundry',
      whatsappNumber: '+6281200000000',
      translations: { id: { tagline: 'Halo' } },
    })

    expect(create).toHaveBeenCalledWith(
      { name: 'Jesi Laundry', whatsappNumber: '+6281200000000' },
      { id: { tagline: 'Halo' } },
      TX,
    )
    expect(update).not.toHaveBeenCalled()
    expect(record).toHaveBeenCalledWith(expect.objectContaining({ action: 'CREATE' }), TX)
  })

  it('refuses to create without both required fields, naming each missing one', async () => {
    const { service, create, record } = setup(null)

    const error = await service
      .update(ACTOR, { translations: { id: { tagline: 'Halo' } } })
      .catch((caught: unknown) => caught)

    expect(error).toBeInstanceOf(ValidationError)
    expect((error as ValidationError).details).toEqual([
      expect.objectContaining({ path: 'body.name' }),
      expect.objectContaining({ path: 'body.whatsappNumber' }),
    ])
    expect(create).not.toHaveBeenCalled()
    expect(record).not.toHaveBeenCalled()
  })

  it('needs the default language to create the profile', async () => {
    const { service, create } = setup(null)

    const error = await service
      .update(ACTOR, {
        name: 'Jesi Laundry',
        whatsappNumber: '+6281200000000',
        translations: { en: { tagline: 'Hi' } },
      })
      .catch((caught: unknown) => caught)

    expect(error).toBeInstanceOf(ValidationError)
    expect(JSON.stringify((error as ValidationError).details)).toContain('body.translations')
    expect(create).not.toHaveBeenCalled()
  })

  it('removes one language, but never the default one', async () => {
    const { service, deleteTranslation, record } = setup()

    await service.removeTranslation(ACTOR, 'en')

    expect(deleteTranslation).toHaveBeenCalledWith('en', TX)
    expect(record).toHaveBeenCalledWith(
      expect.objectContaining({ metadata: { fields: ['translations'], removedLocale: 'en' } }),
      TX,
    )
    await expect(service.removeTranslation(ACTOR, 'id')).rejects.toBeInstanceOf(ValidationError)
  })

  it('answers 404 for a missing profile or language', async () => {
    await expect(setup(null).service.removeTranslation(ACTOR, 'en')).rejects.toBeInstanceOf(
      NotFoundError,
    )
    const { service, deleteTranslation } = setup()
    deleteTranslation.mockResolvedValueOnce(0)
    await expect(service.removeTranslation(ACTOR, 'en')).rejects.toBeInstanceOf(NotFoundError)
  })

  it('checks that referenced media exists before writing anything', async () => {
    const { service, assertMediaExists, update, transaction } = setup(profile(), {
      missingMedia: true,
    })

    await expect(service.update(ACTOR, { logoId: 'missing' })).rejects.toBeInstanceOf(
      ValidationError,
    )

    expect(assertMediaExists).toHaveBeenCalledWith({ logoId: 'missing', ogImageId: undefined })
    expect(update).not.toHaveBeenCalled()
    expect(transaction).not.toHaveBeenCalled()
  })

  it('does not look media up when the images are cleared', async () => {
    const { service, assertMediaExists } = setup()

    await service.update(ACTOR, { logoId: null, ogImageId: null })

    expect(assertMediaExists).toHaveBeenCalledWith({ logoId: null, ogImageId: null })
  })
})
