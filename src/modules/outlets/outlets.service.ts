import { NotFoundError } from '../../core/errors/app-error.js'
import type { BusinessProfileService } from '../business-profile/index.js'
import {
  toOutletDetailDto,
  toOutletDto,
  type OutletDetailDto,
  type OutletDto,
} from './outlets.mapper.js'
import type { OutletsRepository } from './outlets.repository.js'

interface OutletsServiceDeps {
  repository: OutletsRepository
  businessProfile: Pick<BusinessProfileService, 'getContactDefaults'>
}

export function createOutletsService({ repository, businessProfile }: OutletsServiceDeps) {
  return {
    async list(): Promise<OutletDto[]> {
      const [rows, defaults] = await Promise.all([
        repository.findActive(),
        businessProfile.getContactDefaults(),
      ])
      return rows.map((row) => toOutletDto(row, defaults))
    },

    async getBySlug(slug: string): Promise<OutletDetailDto> {
      const [row, defaults] = await Promise.all([
        repository.findActiveBySlug(slug),
        businessProfile.getContactDefaults(),
      ])
      if (row === null) throw new NotFoundError('Outlet not found')
      return toOutletDetailDto(row, defaults)
    },

    findPublicOutletId(slug: string): Promise<string | null> {
      return repository.findActiveId(slug)
    },

    /** The primary active outlet, or null when none is configured. */
    async getPrimary(): Promise<OutletDto | null> {
      const [row, defaults] = await Promise.all([
        repository.findPrimary(),
        businessProfile.getContactDefaults(),
      ])
      return row === null ? null : toOutletDto(row, defaults)
    },
  }
}

export type OutletsService = ReturnType<typeof createOutletsService>
