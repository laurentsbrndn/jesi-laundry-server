import { prisma } from '../../core/db/prisma.js'
import { createBusinessProfileRepository } from './business-profile.repository.js'
import { createBusinessProfileService } from './business-profile.service.js'

export const businessProfileService = createBusinessProfileService(
  createBusinessProfileRepository(prisma),
)

export type { BusinessProfileDto } from './business-profile.mapper.js'
export type { BusinessProfileService, ContactDefaults } from './business-profile.service.js'
