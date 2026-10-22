import { createTranslationPicker } from '../../core/i18n/pick.js'
import { toBusinessProfileDto, type BusinessProfileDto } from './business-profile.mapper.js'
import type { BusinessProfileRepository } from './business-profile.repository.js'

export const DEFAULT_TIMEZONE = 'Asia/Jakarta'

export interface ContactDefaults {
  whatsappNumber: string | null
  whatsappGreeting: string | null
  timezone: string
  /** True when the greeting is in the default language because the requested one is missing. */
  fallback: boolean
}

export function createBusinessProfileService(repository: BusinessProfileRepository) {
  return {
    async getProfile(locale: string): Promise<BusinessProfileDto | null> {
      const row = await repository.findProfile(locale)
      return row === null ? null : toBusinessProfileDto(row, locale)
    },

    /** Business-wide contact data that outlets fall back to. */
    async getContactDefaults(locale: string): Promise<ContactDefaults> {
      const row = await repository.findProfile(locale)
      const picker = createTranslationPicker(locale)
      return {
        whatsappNumber: row?.whatsappNumber ?? null,
        whatsappGreeting: row === null ? null : picker.pick(row.translations).whatsappGreeting,
        timezone: row?.timezone ?? DEFAULT_TIMEZONE,
        fallback: picker.fellBack,
      }
    },
  }
}

export type BusinessProfileService = ReturnType<typeof createBusinessProfileService>
