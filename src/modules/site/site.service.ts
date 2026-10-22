import { NotFoundError } from '../../core/errors/app-error.js'
import type { BusinessProfileDto, BusinessProfileService } from '../business-profile/index.js'
import type { CatalogService, ServiceDto } from '../catalog/index.js'
import type { FaqDto, FaqsService } from '../faqs/index.js'
import type { OutletDto, OutletsService } from '../outlets/index.js'
import type { PromotionDto, PromotionsService } from '../promotions/index.js'
import type { TestimonialDto, TestimonialsService } from '../testimonials/index.js'
import { buildStructuredData } from './structured-data.js'

/** How many featured items the homepage bundle carries. */
export const FEATURED_SERVICES_LIMIT = 8
export const FEATURED_TESTIMONIALS_LIMIT = 6

export interface SiteBundleDto {
  businessProfile: BusinessProfileDto
  primaryOutlet: OutletDto | null
  featuredServices: ServiceDto[]
  featuredTestimonials: TestimonialDto[]
  promotions: PromotionDto[]
  faqs: FaqDto[]
}

interface SiteServiceDeps {
  businessProfile: Pick<BusinessProfileService, 'getProfile'>
  outlets: Pick<OutletsService, 'getPrimary'>
  catalog: Pick<CatalogService, 'listFeatured' | 'getPriceRange'>
  testimonials: Pick<TestimonialsService, 'listFeatured'>
  promotions: Pick<PromotionsService, 'listActive'>
  faqs: Pick<FaqsService, 'list'>
  /** Public frontend origin used as the JSON-LD `url`. */
  siteUrl: string
}

/** Composes the other modules (through their public surface) into the homepage bundle. */
export function createSiteService(deps: SiteServiceDeps) {
  return {
    async getBundle(locale: string): Promise<SiteBundleDto> {
      const [
        businessProfile,
        primaryOutlet,
        featuredServices,
        featuredTestimonials,
        promotions,
        faqs,
      ] = await Promise.all([
        deps.businessProfile.getProfile(locale),
        deps.outlets.getPrimary(locale),
        deps.catalog.listFeatured(FEATURED_SERVICES_LIMIT, locale),
        deps.testimonials.listFeatured(FEATURED_TESTIMONIALS_LIMIT, locale),
        deps.promotions.listActive(locale),
        deps.faqs.list(locale),
      ])
      if (businessProfile === null) throw new NotFoundError('Site is not configured')
      return {
        businessProfile,
        primaryOutlet,
        featuredServices,
        featuredTestimonials,
        promotions,
        faqs,
      }
    },

    async getStructuredData(locale: string): Promise<Record<string, unknown>> {
      const [profile, outlet, priceRange] = await Promise.all([
        deps.businessProfile.getProfile(locale),
        deps.outlets.getPrimary(locale),
        deps.catalog.getPriceRange(),
      ])
      if (profile === null) throw new NotFoundError('Site is not configured')
      return buildStructuredData({ profile, outlet, siteUrl: deps.siteUrl, priceRange })
    },
  }
}

export type SiteService = ReturnType<typeof createSiteService>
