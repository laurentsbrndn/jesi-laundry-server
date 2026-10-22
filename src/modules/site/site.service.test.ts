import { describe, expect, it, vi } from 'vitest'
import { NotFoundError } from '../../core/errors/app-error.js'
import type { BusinessProfileDto } from '../business-profile/index.js'
import { createSiteService } from './site.service.js'

const profile = {
  name: 'Jesi Laundry',
  whatsappNumber: '+6281200000000',
  social: { instagramUrl: null, tiktokUrl: null, facebookUrl: null, googleBusinessUrl: null },
  logo: null,
  ogImage: null,
  phone: null,
  email: null,
} as unknown as BusinessProfileDto

function build(overrides: { profile?: BusinessProfileDto | null } = {}) {
  const deps = {
    businessProfile: {
      getProfile: vi
        .fn()
        .mockResolvedValue(overrides.profile === undefined ? profile : overrides.profile),
    },
    outlets: { getPrimary: vi.fn().mockResolvedValue(null) },
    catalog: {
      listFeatured: vi.fn().mockResolvedValue([]),
      getPriceRange: vi.fn().mockResolvedValue({ min: 5000, max: 9000 }),
    },
    testimonials: { listFeatured: vi.fn().mockResolvedValue([]) },
    promotions: { listActive: vi.fn().mockResolvedValue([]) },
    faqs: { list: vi.fn().mockResolvedValue([]) },
    siteUrl: 'https://jesi.vercel.app',
  }
  return { deps, service: createSiteService(deps) }
}

describe('site service', () => {
  it('composes every section of the homepage bundle', async () => {
    const { service, deps } = build()

    const bundle = await service.getBundle('id')

    expect(Object.keys(bundle).sort()).toEqual([
      'businessProfile',
      'faqs',
      'featuredServices',
      'featuredTestimonials',
      'primaryOutlet',
      'promotions',
    ])
    expect(deps.catalog.listFeatured).toHaveBeenCalledWith(8, 'id')
    expect(deps.testimonials.listFeatured).toHaveBeenCalledWith(6, 'id')
    expect(bundle.primaryOutlet).toBeNull()
  })

  it('asks every section for the requested language', async () => {
    const { service, deps } = build()

    await service.getBundle('en')

    expect(deps.businessProfile.getProfile).toHaveBeenCalledWith('en')
    expect(deps.outlets.getPrimary).toHaveBeenCalledWith('en')
    expect(deps.catalog.listFeatured).toHaveBeenCalledWith(8, 'en')
    expect(deps.testimonials.listFeatured).toHaveBeenCalledWith(6, 'en')
    expect(deps.promotions.listActive).toHaveBeenCalledWith('en')
    expect(deps.faqs.list).toHaveBeenCalledWith('en')
  })

  it('throws NotFoundError when the business profile is missing', async () => {
    const { service } = build({ profile: null })

    await expect(service.getBundle('id')).rejects.toBeInstanceOf(NotFoundError)
    await expect(service.getStructuredData('id')).rejects.toBeInstanceOf(NotFoundError)
  })

  it('builds structured data with the configured site url and price range', async () => {
    const { service } = build()

    await expect(service.getStructuredData('id')).resolves.toMatchObject({
      '@type': 'DryCleaningOrLaundry',
      url: 'https://jesi.vercel.app',
      priceRange: 'Rp5.000 - Rp9.000',
    })
  })
})
