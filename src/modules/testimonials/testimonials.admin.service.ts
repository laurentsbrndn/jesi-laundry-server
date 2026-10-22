import type { Actor } from '../../core/auth/actor.js'
import type { TransactionRunner } from '../../core/db/transaction.js'
import { assertNotDefaultLocale, translationLocales } from '../../core/i18n/admin.js'
import { NotFoundError, ValidationError } from '../../core/errors/app-error.js'
import { definedFields } from '../../core/utils/object.js'
import { applyReorder, findUnknownIds } from '../../core/utils/reorder.js'
import type { AuditService } from '../audit/index.js'
import type { AssertMediaExists } from '../media/index.js'
import { toTestimonialAdminDto, type TestimonialAdminDto } from './testimonials.admin.mapper.js'
import type {
  TestimonialChanges,
  TestimonialsAdminRepository,
} from './testimonials.admin.repository.js'
import type {
  CreateTestimonialBody,
  ListTestimonialsQuery,
  UpdateTestimonialBody,
} from './testimonials.admin.schema.js'

interface TestimonialsAdminServiceDeps {
  repository: TestimonialsAdminRepository
  audit: Pick<AuditService, 'record'>
  transaction: TransactionRunner
  assertMediaExists: AssertMediaExists
}

type Tx = Parameters<Parameters<TransactionRunner>[0]>[0]

export function createTestimonialsAdminService({
  repository,
  audit,
  transaction,
  assertMediaExists,
}: TestimonialsAdminServiceDeps) {
  const entityType = 'testimonial'
  const notFound = () => new NotFoundError('Testimonial not found')

  async function assertServiceExists(serviceId: string | null | undefined, tx: Tx) {
    if (typeof serviceId !== 'string') return
    if (!(await repository.serviceExists(serviceId, tx))) {
      throw new ValidationError([
        { path: 'body.serviceId', message: 'No service with this id exists', code: 'custom' },
      ])
    }
  }

  return {
    async list(
      query: ListTestimonialsQuery,
    ): Promise<{ items: TestimonialAdminDto[]; total: number }> {
      const { items, total } = await repository.findPage({
        ...(query.q !== undefined && { q: query.q }),
        ...(query.status !== undefined && { status: query.status }),
        ...(query.isFeatured !== undefined && { isFeatured: query.isFeatured }),
        ...(query.serviceId !== undefined && { serviceId: query.serviceId }),
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      })
      return { items: items.map(toTestimonialAdminDto), total }
    },

    async get(id: string): Promise<TestimonialAdminDto> {
      const row = await repository.find(id)
      if (row === null) throw notFound()
      return toTestimonialAdminDto(row)
    },

    async create(actor: Actor, input: CreateTestimonialBody): Promise<TestimonialAdminDto> {
      await assertMediaExists({ avatarId: input.avatarId })
      const row = await transaction(async (tx) => {
        await assertServiceExists(input.serviceId, tx)
        const created = await repository.create(
          {
            customerName: input.customerName,
            rating: input.rating,
            translations: input.translations,
            status: input.status,
            isFeatured: input.isFeatured,
            sortOrder: await repository.nextSortOrder(tx),
            ...definedFields({
              avatarId: input.avatarId,
              serviceId: input.serviceId,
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
            metadata: {
              fields: Object.keys(definedFields(input)),
              locales: translationLocales(input.translations),
            },
            ipHash: actor.ipHash,
          },
          tx,
        )
        return created
      })
      return toTestimonialAdminDto(row)
    },

    async update(
      actor: Actor,
      id: string,
      input: UpdateTestimonialBody,
    ): Promise<TestimonialAdminDto> {
      await assertMediaExists({ avatarId: input.avatarId })
      const { translations, ...scalars } = input
      const changes: TestimonialChanges = definedFields(scalars)
      const row = await transaction(async (tx) => {
        if ((await repository.find(id, tx)) === null) throw notFound()
        await assertServiceExists(input.serviceId, tx)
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
      return toTestimonialAdminDto(row)
    },

    /** Only APPROVED testimonials are public; any status may move to any other. */
    async updateStatus(
      actor: Actor,
      id: string,
      status: 'PENDING' | 'APPROVED' | 'REJECTED',
    ): Promise<TestimonialAdminDto> {
      const row = await transaction(async (tx) => {
        const current = await repository.find(id, tx)
        if (current === null) throw notFound()
        if (current.status === status) return current
        const updated = await repository.update(id, { status }, undefined, tx)
        await audit.record(
          {
            adminUserId: actor.id,
            action: 'UPDATE',
            entityType,
            entityId: id,
            metadata: { fields: ['status'] },
            ipHash: actor.ipHash,
          },
          tx,
        )
        return updated
      })
      return toTestimonialAdminDto(row)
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
            {
              path: 'body.ids',
              message: `Unknown testimonial ids: ${unknown.join(', ')}`,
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

export type TestimonialsAdminService = ReturnType<typeof createTestimonialsAdminService>
