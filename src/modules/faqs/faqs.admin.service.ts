import type { Actor } from '../../core/auth/actor.js'
import type { TransactionRunner } from '../../core/db/transaction.js'
import { assertNotDefaultLocale, translationLocales } from '../../core/i18n/admin.js'
import { NotFoundError, ValidationError } from '../../core/errors/app-error.js'
import { definedFields } from '../../core/utils/object.js'
import { applyReorder, findUnknownIds } from '../../core/utils/reorder.js'
import type { AuditService } from '../audit/index.js'
import { toFaqAdminDto, type FaqAdminDto } from './faqs.admin.mapper.js'
import type { FaqsAdminRepository } from './faqs.admin.repository.js'
import type { CreateFaqBody, ListFaqsQuery, UpdateFaqBody } from './faqs.admin.schema.js'

interface FaqsAdminServiceDeps {
  repository: FaqsAdminRepository
  audit: Pick<AuditService, 'record'>
  transaction: TransactionRunner
}

export function createFaqsAdminService({ repository, audit, transaction }: FaqsAdminServiceDeps) {
  const entityType = 'faq'
  const notFound = () => new NotFoundError('FAQ not found')

  return {
    async list(query: ListFaqsQuery): Promise<{ items: FaqAdminDto[]; total: number }> {
      const { items, total } = await repository.findPage({
        ...(query.q !== undefined && { q: query.q }),
        ...(query.isPublished !== undefined && { isPublished: query.isPublished }),
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      })
      return { items: items.map(toFaqAdminDto), total }
    },

    async get(id: string): Promise<FaqAdminDto> {
      const row = await repository.find(id)
      if (row === null) throw notFound()
      return toFaqAdminDto(row)
    },

    async create(actor: Actor, input: CreateFaqBody): Promise<FaqAdminDto> {
      const row = await transaction(async (tx) => {
        const created = await repository.create(
          {
            isPublished: input.isPublished,
            translations: input.translations,
            sortOrder: await repository.nextSortOrder(tx),
          },
          tx,
        )
        await audit.record(
          {
            adminUserId: actor.id,
            action: 'CREATE',
            entityType,
            entityId: created.id,
            metadata: {
              fields: Object.keys(input),
              locales: translationLocales(input.translations),
            },
            ipHash: actor.ipHash,
          },
          tx,
        )
        return created
      })
      return toFaqAdminDto(row)
    },

    async update(actor: Actor, id: string, input: UpdateFaqBody): Promise<FaqAdminDto> {
      const { translations, ...scalars } = input
      const changes = definedFields(scalars)
      const row = await transaction(async (tx) => {
        if ((await repository.find(id, tx)) === null) throw notFound()
        const updated = await repository.update(id, changes, translations, tx)
        await audit.record(
          {
            adminUserId: actor.id,
            action: 'UPDATE',
            entityType,
            entityId: id,
            metadata: { fields: Object.keys(changes), locales: translationLocales(translations) },
            ipHash: actor.ipHash,
          },
          tx,
        )
        return updated
      })
      return toFaqAdminDto(row)
    },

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

    async removeTranslation(actor: Actor, id: string, locale: string): Promise<void> {
      assertNotDefaultLocale(locale)
      await transaction(async (tx) => {
        if ((await repository.find(id, tx)) === null) throw notFound()
        if ((await repository.deleteTranslation(id, locale, tx)) === 0) {
          throw new NotFoundError('Translation not found')
        }
        await audit.record(
          {
            adminUserId: actor.id,
            action: 'UPDATE',
            entityType,
            entityId: id,
            metadata: { fields: ['translations'], removedLocale: locale },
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
            { path: 'body.ids', message: `Unknown FAQ ids: ${unknown.join(', ')}`, code: 'custom' },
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

export type FaqsAdminService = ReturnType<typeof createFaqsAdminService>
