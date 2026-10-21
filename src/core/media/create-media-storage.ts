import { env } from '../../config/env.js'
import { createCloudinaryStorage } from './cloudinary-storage.js'
import type { MediaStorage } from './media-storage.js'

/** The Cloudinary storage, or null when the credentials are not configured (allowed outside production). */
export function createMediaStorage(): MediaStorage | null {
  if (
    env.CLOUDINARY_CLOUD_NAME === undefined ||
    env.CLOUDINARY_API_KEY === undefined ||
    env.CLOUDINARY_API_SECRET === undefined
  ) {
    return null
  }
  return createCloudinaryStorage({
    credentials: {
      cloudName: env.CLOUDINARY_CLOUD_NAME,
      apiKey: env.CLOUDINARY_API_KEY,
      apiSecret: env.CLOUDINARY_API_SECRET,
    },
    folder: env.CLOUDINARY_FOLDER,
  })
}
