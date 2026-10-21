import { prisma } from '../../core/db/prisma.js'
import { createGalleryController } from './gallery.controller.js'
import { createGalleryPublicRouter } from './gallery.public.routes.js'
import { createGalleryRepository } from './gallery.repository.js'
import { createGalleryService } from './gallery.service.js'

export const galleryPublicRouter = createGalleryPublicRouter(
  createGalleryController(createGalleryService(createGalleryRepository(prisma))),
)
