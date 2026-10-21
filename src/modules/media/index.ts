import type { Router } from 'express'
import { env } from '../../config/env.js'
import { prisma } from '../../core/db/prisma.js'
import { runInTransaction } from '../../core/db/transaction.js'
import { logger } from '../../core/logger.js'
import { createMediaStorage } from '../../core/media/create-media-storage.js'
import type { MediaStorage } from '../../core/media/media-storage.js'
import { auditService } from '../audit/index.js'
import { createAssertMediaExists } from './media.references.js'
import { createMediaAdminRouter as buildAdminRouter } from './media.admin.routes.js'
import { createMediaController } from './media.controller.js'
import { createMediaRepository } from './media.repository.js'
import { createMediaService } from './media.service.js'

export { mediaSelect, toMediaDto, toNullableMediaDto } from './media.mapper.js'
export type { MediaDto, MediaRow } from './media.mapper.js'

export interface MediaOverrides {
  /** `null` means "Cloudinary not configured". */
  storage?: MediaStorage | null
}

/** Builds the admin media router. Real Cloudinary by default; the storage is replaceable in tests. */
export function createMediaAdminRouter(overrides: MediaOverrides = {}): Router {
  const storage = overrides.storage === undefined ? createMediaStorage() : overrides.storage
  const service = createMediaService({
    repository: createMediaRepository(prisma),
    storage,
    audit: auditService,
    transaction: runInTransaction,
    logger,
  })
  return buildAdminRouter(createMediaController(service, storage?.folder ?? env.CLOUDINARY_FOLDER))
}

export type { AssertMediaExists } from './media.references.js'

/** Fails with a 400 on the field when a referenced media id does not exist (null and undefined pass). */
export const assertMediaExists = createAssertMediaExists(createMediaRepository(prisma))
