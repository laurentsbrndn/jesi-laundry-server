import { prisma } from '../../core/db/prisma.js'
import { runInTransaction } from '../../core/db/transaction.js'
import { auditService } from '../audit/index.js'
import { assertMediaExists } from '../media/index.js'
import { createCatalogAdminController } from './catalog.admin.controller.js'
import { createCatalogAdminRepository } from './catalog.admin.repository.js'
import { createCatalogAdminRouter } from './catalog.admin.routes.js'
import { createCatalogAdminService } from './catalog.admin.service.js'
import { createCatalogController } from './catalog.controller.js'
import { createCatalogPublicRouter } from './catalog.public.routes.js'
import { createCatalogRepository } from './catalog.repository.js'
import { createCatalogService } from './catalog.service.js'

export const catalogService = createCatalogService(createCatalogRepository(prisma))

export const catalogPublicRouter = createCatalogPublicRouter(
  createCatalogController(catalogService),
)

export type { ServiceDto } from './catalog.mapper.js'
export type { CatalogService } from './catalog.service.js'

export const catalogAdminRouter = createCatalogAdminRouter(
  createCatalogAdminController(
    createCatalogAdminService({
      repository: createCatalogAdminRepository(prisma),
      audit: auditService,
      transaction: runInTransaction,
      assertMediaExists,
    }),
  ),
)
