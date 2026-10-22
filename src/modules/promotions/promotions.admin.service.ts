import type { Actor } from '../../core/auth/actor.js'
import type { TransactionRunner } from '../../core/db/transaction.js'
import { ConflictError, NotFoundError, ValidationError } from '../../core/errors/app-error.js'
import { definedFields } from '../../core/utils/object.js'
import { applyReorder, findUnknownIds } from '../../core/utils/reorder.js'
import { slugify, uniqueSlug } from '../../core/utils/slug.js'
import type { AuditService } from '../audit/index.js'
import type { AssertMediaExists } from '../media/index.js'
import { toPromotionAdminDto, type PromotionAdminDto } from './promotions.admin.mapper.js'
import type { PromotionChanges, PromotionsAdminRepository } from './promotions.admin.repository.js'
import type {
  CreatePromotionBody,
  ListPromotionsQuery,
  UpdatePromotionBody,
} from './promotions.admin.schema.js'

interface PromotionsAdminServiceDeps {
  repository: PromotionsAdminRepository
  audit: Pick<AuditService, 'record'>
  transaction: TransactionRunner
  assertMediaExists: AssertMediaExists
  /** Injected so tests control "now". */
  now?: () => Date
}

export interface Warning {
  field: string
  message: string
}

export interface WithWarnings<T> {
  data: T
  warnings: Warning[]
}

const ALREADY_ENDED: Warning = {
  field: 'endsAt',
  message: 'This promotion has already ended, so visitors will not see it.',
}

export function createPromotionsAdminService({
  repository,
  audit,
  transaction,
  assertMediaExists,
  now = () => new Date(),
}: PromotionsAdminServiceDeps) {
  const entityType = 'promotion'
  const notFound = () => new NotFoundError('Promotion not found')

  const endBeforeStart = () =>
    new ValidationError([
      { path: 'body.endsAt', message: 'The end must be after the start', code: 'custom' },
    ])

  function withWarnings(
    row: Parameters<typeof toPromotionAdminDto>[0],
    at: Date,
  ): WithWarnings<PromotionAdminDto> {
    return {
      data: toPromotionAdminDto(row, at),
      warnings: row.endsAt < at ? [ALREADY_ENDED] : [],
    }
  }

  return {
    async list(query: ListPromotionsQuery): Promise<{ items: PromotionAdminDto[]; total: number }> {
      const at = now()
      const { items, total } = await repository.findPage({
        ...(query.q !== undefined && { q: query.q }),
        ...(query.isActive !== undefined && { isActive: query.isActive }),
        ...(query.state !== undefined && { state: query.state }),
        now: at,
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      })
      return { items: items.map((row) => toPromotionAdminDto(row, at)), total }
    },

    async get(id: string): Promise<PromotionAdminDto> {
      const row = await repository.find(id)
      if (row === null) throw notFound()
      return toPromotionAdminDto(row, now())
    },

    async create(
      actor: Actor,
      input: CreatePromotionBody,
    ): Promise<WithWarnings<PromotionAdminDto>> {
      await assertMediaExists({ imageId: input.imageId })
      const baseSlug = input.slug ?? slugify(input.title)
      if (baseSlug === '') {
        throw new ValidationError([
          {
            path: 'body.title',
            message: 'The title must contain letters or digits',
            code: 'custom',
          },
        ])
      }
      const row = await transaction(async (tx) => {
        let slug = baseSlug
        if (input.slug !== undefined) {
          if (await repository.slugTaken(slug, undefined, tx)) {
            throw new ConflictError('This slug is already used by another promotion')
          }
        } else {
          slug = await uniqueSlug(baseSlug, (candidate) =>
            repository.slugTaken(candidate, undefined, tx),
          )
        }
        const created = await repository.create(
          {
            title: input.title,
            slug,
            startsAt: input.startsAt,
            endsAt: input.endsAt,
            isActive: input.isActive,
            sortOrder: await repository.nextSortOrder(tx),
            ...definedFields({
              description: input.description,
              badgeText: input.badgeText,
              terms: input.terms,
              imageId: input.imageId,
            }),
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
      return withWarnings(row, now())
    },

    async update(
      actor: Actor,
      id: string,
      input: UpdatePromotionBody,
    ): Promise<WithWarnings<PromotionAdminDto>> {
      await assertMediaExists({ imageId: input.imageId })
      const changes: PromotionChanges = definedFields(input)
      const row = await transaction(async (tx) => {
        const current = await repository.find(id, tx)
        if (current === null) throw notFound()
        const startsAt = input.startsAt ?? current.startsAt
        const endsAt = input.endsAt ?? current.endsAt
        if (endsAt <= startsAt) throw endBeforeStart()
        if (
          input.slug !== undefined &&
          input.slug !== current.slug &&
          (await repository.slugTaken(input.slug, id, tx))
        ) {
          throw new ConflictError('This slug is already used by another promotion')
        }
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
      return withWarnings(row, now())
    },

    async remove(actor: Actor, id: string): Promise<void> {
      await transaction(async (tx) => {
        const current = await repository.find(id, tx)
        if (current === null) throw notFound()
        await repository.delete(id, tx)
        await audit.record(
          {
            adminUserId: actor.id,
            action: 'DELETE',
            entityType,
            entityId: id,
            metadata: { slug: current.slug },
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
              message: `Unknown promotion ids: ${unknown.join(', ')}`,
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

export type PromotionsAdminService = ReturnType<typeof createPromotionsAdminService>
