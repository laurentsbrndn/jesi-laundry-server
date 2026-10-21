import { toBusinessProfileDto, type BusinessProfileDto } from './business-profile.mapper.js'
import type { BusinessProfileRepository } from './business-profile.repository.js'

export const DEFAULT_TIMEZONE = 'Asia/Jakarta'

export interface ContactDefaults {
  whatsappNumber: string | null
  whatsappGreeting: string | null
  timezone: string
}

export function createBusinessProfileService(repository: BusinessProfileRepository) {
  return {
    async getProfile(): Promise<BusinessProfileDto | null> {
      const row = await repository.findProfile()
      return row === null ? null : toBusinessProfileDto(row)
    },

    /** Business-wide contact data that outlets fall back to. */
    async getContactDefaults(): Promise<ContactDefaults> {
      const row = await repository.findProfile()
      return {
        whatsappNumber: row?.whatsappNumber ?? null,
        whatsappGreeting: row?.whatsappGreeting ?? null,
        timezone: row?.timezone ?? DEFAULT_TIMEZONE,
      }
    },
  }
}

export type BusinessProfileService = ReturnType<typeof createBusinessProfileService>
