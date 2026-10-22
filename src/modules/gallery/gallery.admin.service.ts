import type { Actor } from '../../core/auth/actor.js'
import type { TransactionRunner } from '../../core/db/transaction.js'
import { ConflictError, NotFoundError, ValidationError } from '../../core/errors/app-error.js'
import { definedFields } from '../../core/utils/object.js'
import { applyReorder, findUnknownIds } from '../../core/utils/reorder.js'
import type { AuditService } from '../audit/index.js'
import type { AssertMediaExists } from '../media/index.js'
import { toGalleryItemAdminDto, type GalleryItemAdminDto } from './gallery.admin.mapper.js'
import type { GalleryAdminRepository } from './gallery.admin.repository.js'
import type {
  CreateGalleryItemBody,
  ListGalleryQuery,
  UpdateGalleryItemBody,
} from './gallery.admin.schema.js'

interface GalleryAdminServiceDeps {
  repository: GalleryAdminRepository
  audit: Pick<AuditService, 'record'>
  transaction: TransactionRunner
  assertMediaExists: AssertMediaExists
}

export function createGalleryAdminService({
  repository,
  audit,
  transaction,
  assertMediaExists,
}: GalleryAdminServiceDeps) {
  const entityType = 'gallery_item'
  const notFound = () => new NotFoundError('Gallery item not found')

  return {
    async list(query: ListGalleryQuery): Promise<{ items: GalleryItemAdminDto[]; total: number }> {
      const { items, total } = await repository.findPage({
        ...(query.isPublished !== undefined && { isPublished: query.isPublished }),
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      })
      return { items: items.map(toGalleryItemAdminDto), total }
    },

    async get(id: string): Promise<GalleryItemAdminDto> {
      const row = await repository.find(id)
      if (row === null) throw notFound()
      return toGalleryItemAdminDto(row)
    },

    /** The same media asset can be in the gallery only once. */
    async create(actor: Actor, input: CreateGalleryItemBody): Promise<GalleryItemAdminDto> {
      await assertMediaExists({ mediaId: input.mediaId })
      const row = await transaction(async (tx) => {
        if (await repository.mediaInGallery(input.mediaId, tx)) {
          throw new ConflictError('This image is already in the gallery')
        }
        const created = await repository.create(
          {
            mediaId: input.mediaId,
            isPublished: input.isPublished,
            sortOrder: await repository.nextSortOrder(tx),
            ...definedFields({ caption: input.caption }),
          },
          tx,
        )
        await audit.record(
          {
            adminUserId: actor.id,
            action: 'CREATE',
            entityType,
            entityId: created.id,
            metadata: { fields: Object.keys(definedFields(input)) },
            ipHash: actor.ipHash,
          },
          tx,
        )
        return created
      })
      return toGalleryItemAdminDto(row)
    },

    async update(
      actor: Actor,
      id: string,
      input: UpdateGalleryItemBody,
    ): Promise<GalleryItemAdminDto> {
      const changes = definedFields(input)
      const row = await transaction(async (tx) => {
        if ((await repository.find(id, tx)) === null) throw notFound()
        const updated = await repository.update(id, changes, tx)
        await audit.record(
          {
            adminUserId: actor.id,
            action: 'UPDATE',
            entityType,
            entityId: id,
            metadata: { fields: Object.keys(changes) },
            ipHash: actor.ipHash,
          },
          tx,
        )
        return updated
      })
      return toGalleryItemAdminDto(row)
    },

    /** Removes the gallery row only; the media asset stays in the media library. */
    async remove(actor: Actor, id: string): Promise<void> {
      await transaction(async (tx) => {
        if ((await repository.find(id, tx)) === null) throw notFound()
        await repository.delete(id, tx)
        await audit.record(
          {
            adminUserId: actor.id,
            action: 'DELETE',
            entityType,
            entityId: id,
            ipHash: actor.ipHash,
          },
          tx,
        )
      })
    },

    async reorder(actor: Actor, ids: readonly string[]): Promise<void> {
      await transaction(async (tx) => {
        const unknown = findUnknownIds(ids, await repository.findExistingIds(ids, tx))
        if (unknown.length > 0) {
          throw new ValidationError([
            {
              path: 'body.ids',
              message: `Unknown gallery item ids: ${unknown.join(', ')}`,
              code: 'custom',
            },
          ])
        }
        await applyReorder(ids, (id, order) => repository.setSortOrder(id, order, tx))
        await audit.record(
          {
            adminUserId: actor.id,
            action: 'UPDATE',
            entityType,
            metadata: { fields: ['sortOrder'], count: ids.length },
            ipHash: actor.ipHash,
          },
          tx,
        )
      })
    },
  }
}

export type GalleryAdminService = ReturnType<typeof createGalleryAdminService>
