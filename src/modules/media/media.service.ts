import type { Logger } from 'pino'
import type { Actor } from '../../core/auth/actor.js'
import type { TransactionRunner } from '../../core/db/transaction.js'
import { ConflictError, NotFoundError, ValidationError } from '../../core/errors/app-error.js'
import type { MediaStorage, UploadSignature } from '../../core/media/media-storage.js'
import type { AuditService } from '../audit/index.js'
import { toMediaAdminDto, type MediaAdminDto } from './media.admin.mapper.js'
import { MediaNotConfiguredError } from './media.errors.js'
import type { MediaRepository } from './media.repository.js'
import type { RegisterMediaBody } from './media.schema.js'

/** Formats Cloudinary reports for JPEG, PNG, WebP, and AVIF (it reports JPEG as "jpg"). */
export const ALLOWED_FORMATS: readonly string[] = ['jpg', 'png', 'webp', 'avif']
export const MAX_BYTES = 5 * 1024 * 1024

interface MediaServiceDeps {
  repository: MediaRepository
  /** Null when Cloudinary is not configured (local development). */
  storage: MediaStorage | null
  audit: Pick<AuditService, 'record'>
  transaction: TransactionRunner
  logger: Logger
}

export function createMediaService({
  repository,
  storage,
  audit,
  transaction,
  logger,
}: MediaServiceDeps) {
  const requireStorage = (): MediaStorage => {
    if (storage === null) throw new MediaNotConfiguredError()
    return storage
  }

  const rejectPublicId = (message: string): ValidationError =>
    new ValidationError([{ path: 'body.publicId', message, code: 'custom' }])

  /** Best effort: a rejected upload should not stay on Cloudinary, but cleanup must not mask the 400. */
  async function discard(publicId: string): Promise<void> {
    try {
      await requireStorage().deleteResource(publicId)
    } catch (error) {
      logger.warn({ err: error, publicId }, 'Could not remove a rejected upload from Cloudinary')
    }
  }

  return {
    async list(query: {
      q?: string | undefined
      page: number
      pageSize: number
    }): Promise<{ items: MediaAdminDto[]; total: number }> {
      const { items, total } = await repository.findPage({
        ...(query.q !== undefined && { q: query.q }),
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      })
      return { items: items.map(toMediaAdminDto), total }
    },

    sign(): UploadSignature {
      return requireStorage().signUpload()
    },

    /**
     * Registers an asset the browser already uploaded. Everything stored comes from Cloudinary's own
     * description of the asset, never from the request.
     */
    async register(actor: Actor, input: RegisterMediaBody): Promise<MediaAdminDto> {
      const cloudinary = requireStorage()
      if (await repository.publicIdExists(input.publicId)) {
        throw new ConflictError('This asset is already registered')
      }

      const resource = await cloudinary.getResource(input.publicId)
      if (resource === null)
        throw rejectPublicId('No image with this public id exists on Cloudinary')

      // From here on the asset is inside our folder (the schema guarantees the prefix), so a rejected
      // upload is safe to remove.
      if (resource.resourceType !== 'image' || resource.type !== 'upload') {
        await discard(input.publicId)
        throw rejectPublicId('Only uploaded images are accepted')
      }
      if (!ALLOWED_FORMATS.includes(resource.format.toLowerCase())) {
        await discard(input.publicId)
        throw rejectPublicId(
          `Format "${resource.format}" is not allowed (use jpg, png, webp, or avif)`,
        )
      }
      if (resource.bytes > MAX_BYTES) {
        await discard(input.publicId)
        throw rejectPublicId('The image is larger than 5 MB')
      }
      if (resource.width <= 0 || resource.height <= 0) {
        await discard(input.publicId)
        throw rejectPublicId('The image has no valid dimensions')
      }

      const row = await transaction(async (tx) => {
        const created = await repository.create(
          {
            publicId: resource.publicId,
            url: resource.url,
            width: resource.width,
            height: resource.height,
            format: resource.format.toLowerCase(),
            bytes: resource.bytes,
            altText: input.altText ?? null,
            uploadedById: actor.id,
          },
          tx,
        )
        await audit.record(
          {
            adminUserId: actor.id,
            action: 'CREATE',
            entityType: 'media_asset',
            entityId: created.id,
            metadata: { publicId: created.publicId, format: created.format, bytes: created.bytes },
            ipHash: actor.ipHash,
          },
          tx,
        )
        return created
      })
      return toMediaAdminDto(row)
    },

    async updateAltText(actor: Actor, id: string, altText: string | null): Promise<MediaAdminDto> {
      const row = await transaction(async (tx) => {
        if ((await repository.findById(id, tx)) === null) throw new NotFoundError('Media not found')
        const updated = await repository.updateAltText(id, altText, tx)
        await audit.record(
          {
            adminUserId: actor.id,
            action: 'UPDATE',
            entityType: 'media_asset',
            entityId: id,
            metadata: { fields: ['altText'] },
            ipHash: actor.ipHash,
          },
          tx,
        )
        return updated
      })
      return toMediaAdminDto(row)
    },

    /**
     * Refuses while anything uses the asset. The database row (and its audit row) go first; the file
     * on Cloudinary is removed afterwards. If that last step fails the row is already gone, so the
     * leftover file is logged as an orphan instead of failing the request.
     */
    async remove(actor: Actor, id: string): Promise<void> {
      const publicId = await transaction(async (tx) => {
        const media = await repository.findById(id, tx)
        if (media === null) throw new NotFoundError('Media not found')
        const usages = await repository.findUsages(id, tx)
        if (usages.length > 0) {
          throw new ConflictError('This media is still in use', usages)
        }
        await repository.delete(id, tx)
        await audit.record(
          {
            adminUserId: actor.id,
            action: 'DELETE',
            entityType: 'media_asset',
            entityId: id,
            metadata: { publicId: media.publicId },
            ipHash: actor.ipHash,
          },
          tx,
        )
        return media.publicId
      })

      if (storage === null) {
        logger.warn({ publicId }, 'Media storage is not configured: the file was not removed')
        return
      }
      try {
        await storage.deleteResource(publicId)
      } catch (error) {
        logger.error(
          { err: error, publicId },
          'Orphaned file left on Cloudinary after deleting media',
        )
      }
    },
  }
}

export type MediaService = ReturnType<typeof createMediaService>
