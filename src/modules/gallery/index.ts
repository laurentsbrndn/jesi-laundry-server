import { prisma } from '../../core/db/prisma.js'
import { runInTransaction } from '../../core/db/transaction.js'
import { auditService } from '../audit/index.js'
import { assertMediaExists } from '../media/index.js'
import { createGalleryAdminController } from './gallery.admin.controller.js'
import { createGalleryAdminRepository } from './gallery.admin.repository.js'
import { createGalleryAdminRouter } from './gallery.admin.routes.js'
import { createGalleryAdminService } from './gallery.admin.service.js'
import { createGalleryController } from './gallery.controller.js'
import { createGalleryPublicRouter } from './gallery.public.routes.js'
import { createGalleryRepository } from './gallery.repository.js'
import { createGalleryService } from './gallery.service.js'

export const galleryPublicRouter = createGalleryPublicRouter(
  createGalleryController(createGalleryService(createGalleryRepository(prisma))),
)

export const galleryAdminRouter = createGalleryAdminRouter(
  createGalleryAdminController(
    createGalleryAdminService({
      repository: createGalleryAdminRepository(prisma),
      audit: auditService,
      transaction: runInTransaction,
      assertMediaExists,
    }),
  ),
)
