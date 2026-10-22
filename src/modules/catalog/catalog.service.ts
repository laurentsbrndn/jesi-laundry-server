import { NotFoundError } from '../../core/errors/app-error.js'
import {
  toCategoryDto,
  toServiceDetailDto,
  toServiceDto,
  type CategoryDto,
  type ServiceDetailDto,
  type ServiceDto,
} from './catalog.mapper.js'
import type { CatalogRepository } from './catalog.repository.js'

export interface ServicesPage {
  items: ServiceDto[]
  total: number
}

export function createCatalogService(repository: CatalogRepository) {
  return {
    async listCategories(locale: string): Promise<CategoryDto[]> {
      const rows = await repository.findActiveCategories(locale)
      return rows.map((row) => toCategoryDto(row, locale))
    },

    async listServices(
      query: {
        category?: string | undefined
        featured?: boolean | undefined
        page: number
        pageSize: number
      },
      locale: string,
    ): Promise<ServicesPage> {
      const { items, total } = await repository.findServices({
        ...(query.category !== undefined && { categorySlug: query.category }),
        ...(query.featured !== undefined && { featured: query.featured }),
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
        locale,
      })
      return { items: items.map((row) => toServiceDto(row, locale)), total }
    },

    async getService(slug: string, locale: string): Promise<ServiceDetailDto> {
      const row = await repository.findServiceBySlug(slug, locale)
      if (row === null) throw new NotFoundError('Service not found')
      return toServiceDetailDto(row, locale)
    },

    findPublicServiceId(slug: string): Promise<string | null> {
      return repository.findPublicServiceId(slug)
    },

    async listFeatured(limit: number, locale: string): Promise<ServiceDto[]> {
      const rows = await repository.findFeaturedServices(limit, locale)
      return rows.map((row) => toServiceDto(row, locale))
    },

    getPriceRange(): Promise<{ min: number; max: number } | null> {
      return repository.findPriceRange()
    },
  }
}

export type CatalogService = ReturnType<typeof createCatalogService>
