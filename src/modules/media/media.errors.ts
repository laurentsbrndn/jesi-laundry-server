import { AppError } from '../../core/errors/app-error.js'

/** Raised by sign and register when no Cloudinary credentials are configured (dev only). */
export class MediaNotConfiguredError extends AppError {
  constructor() {
    super('INTERNAL_ERROR', 'Media storage is not configured')
  }
}
