import { prisma } from '../../core/db/prisma.js'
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
