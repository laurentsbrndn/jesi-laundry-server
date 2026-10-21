import { Router } from 'express'
import { type GalleryController, validateGalleryQuery } from './gallery.controller.js'

export function createGalleryPublicRouter(controller: GalleryController): Router {
  const router = Router()
  router.get('/gallery', validateGalleryQuery, controller.list)
  return router
}
