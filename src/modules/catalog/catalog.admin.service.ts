import type { Actor } from '../../core/auth/actor.js'
import type { TransactionRunner } from '../../core/db/transaction.js'
import { ConflictError, NotFoundError, ValidationError } from '../../core/errors/app-error.js'
import { definedFields } from '../../core/utils/object.js'
import { applyReorder, findUnknownIds } from '../../core/utils/reorder.js'
import { slugify, uniqueSlug } from '../../core/utils/slug.js'
import type { AuditService } from '../audit/index.js'
import type { AssertMediaExists } from '../media/index.js'
import {
  toCategoryAdminDto,
  toPriceAdminDto,
  toServiceAdminDetailDto,
  toServiceAdminDto,
  type CategoryAdminDto,
  type PriceAdminDto,
  type ServiceAdminDetailDto,
  type ServiceAdminDto,
} from './catalog.admin.mapper.js'
import type {
  CatalogAdminRepository,
  CategoryChanges,
  PriceChanges,
  ServiceChanges,
} from './catalog.admin.repository.js'
import type {
  CreateCategoryBody,
  CreatePriceBody,
  CreateServiceBody,
  ListCategoriesQuery,
  ListServicesQuery,
  UpdateCategoryBody,
  UpdatePriceBody,
  UpdateServiceBody,
} from './catalog.admin.schema.js'

interface CatalogAdminServiceDeps {
  repository: CatalogAdminRepository
  audit: Pick<AuditService, 'record'>
  transaction: TransactionRunner
  assertMediaExists: AssertMediaExists
}

type Tx = Parameters<Parameters<TransactionRunner>[0]>[0]

export interface Warning {
  field: string
  message: string
}

export interface WithWarnings<T> {
  data: T
  warnings: Warning[]
}

const NO_ACTIVE_PRICE: Warning = {
  field: 'prices',
  message:
    'This service is active but has no active price, so visitors see it without any price. Add or activate a price.',
}

export function createCatalogAdminService({
  repository,
  audit,
  transaction,
  assertMediaExists,
}: CatalogAdminServiceDeps) {
  const categoryEntity = 'service_category'
  const serviceEntity = 'service'
  const priceEntity = 'service_price'

  const notFoundCategory = () => new NotFoundError('Service category not found')
  const notFoundService = () => new NotFoundError('Service not found')
  const notFoundPrice = () => new NotFoundError('Price not found')

  function unknownIds(path: string, what: string, ids: readonly string[]): ValidationError {
    return new ValidationError([{ path, message: `${what}: ${ids.join(', ')}`, code: 'custom' }])
  }

  async function requireCategoryForBody(categoryId: string, tx: Tx): Promise<void> {
    if ((await repository.findCategory(categoryId, tx)) === null) {
      throw new ValidationError([
        { path: 'body.categoryId', message: 'No category with this id exists', code: 'custom' },
      ])
    }
  }

  /** Resolves a slug: generated ones get a numeric suffix when taken, supplied ones must be free. */
  async function resolveSlug(
    supplied: string | undefined,
    name: string,
    taken: (slug: string) => Promise<boolean>,
    what: string,
  ): Promise<string> {
    if (supplied !== undefined) {
      if (await taken(supplied))
        throw new ConflictError(`This slug is already used by another ${what}`)
      return supplied
    }
    return uniqueSlug(slugify(name), taken)
  }

  function assertSlugable(name: string, supplied: string | undefined): void {
    if (supplied === undefined && slugify(name) === '') {
      throw new ValidationError([
        { path: 'body.name', message: 'The name must contain letters or digits', code: 'custom' },
      ])
    }
  }

  function warningsFor(service: { isActive: boolean; _count: { prices: number } }): Warning[] {
    return service.isActive && service._count.prices === 0 ? [NO_ACTIVE_PRICE] : []
  }

  return {
    // Categories

    async listCategories(
      query: ListCategoriesQuery,
    ): Promise<{ items: CategoryAdminDto[]; total: number }> {
      const { items, total } = await repository.findCategoryPage({
        ...(query.q !== undefined && { q: query.q }),
        ...(query.isActive !== undefined && { isActive: query.isActive }),
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      })
      return { items: items.map(toCategoryAdminDto), total }
    },

    async getCategory(id: string): Promise<CategoryAdminDto> {
      const row = await repository.findCategory(id)
      if (row === null) throw notFoundCategory()
      return toCategoryAdminDto(row)
    },

    async createCategory(actor: Actor, input: CreateCategoryBody): Promise<CategoryAdminDto> {
      assertSlugable(input.name, input.slug)
      const row = await transaction(async (tx) => {
        const slug = await resolveSlug(
          input.slug,
          input.name,
          (candidate) => repository.categorySlugTaken(candidate, undefined, tx),
          'category',
        )
        const created = await repository.createCategory(
          {
            name: input.name,
            slug,
            isActive: input.isActive,
            sortOrder: await repository.nextCategorySortOrder(tx),
            ...definedFields({ description: input.description }),
          },
          tx,
        )
        await audit.record(
          {
            adminUserId: actor.id,
            action: 'CREATE',
            entityType: categoryEntity,
            entityId: created.id,
            metadata: { fields: Object.keys(definedFields(input)) },
            ipHash: actor.ipHash,
          },
          tx,
        )
        return created
      })
      return toCategoryAdminDto(row)
    },

    async updateCategory(
      actor: Actor,
      id: string,
      input: UpdateCategoryBody,
    ): Promise<CategoryAdminDto> {
      const changes = definedFields(input) as CategoryChanges
      const row = await transaction(async (tx) => {
        const current = await repository.findCategory(id, tx)
        if (current === null) throw notFoundCategory()
        if (
          input.slug !== undefined &&
          input.slug !== current.slug &&
          (await repository.categorySlugTaken(input.slug, id, tx))
        ) {
          throw new ConflictError('This slug is already used by another category')
        }
        const updated = await repository.updateCategory(id, changes, tx)
        await audit.record(
          {
            adminUserId: actor.id,
            action: 'UPDATE',
            entityType: categoryEntity,
            entityId: id,
            metadata: { fields: Object.keys(changes) },
            ipHash: actor.ipHash,
          },
          tx,
        )
        return updated
      })
      return toCategoryAdminDto(row)
    },

    /** A category with services cannot be deleted (409 lists them); deactivate it instead. */
    async removeCategory(actor: Actor, id: string): Promise<void> {
      await transaction(async (tx) => {
        const current = await repository.findCategory(id, tx)
        if (current === null) throw notFoundCategory()
        if (current._count.services > 0) {
          const blocking = await repository.findServicesOfCategory(id, tx)
          throw new ConflictError(
            'This category still has services. Move or delete them first, or deactivate the category.',
            blocking.map((service) => ({ type: 'service', id: service.id, name: service.name })),
          )
        }
        await repository.deleteCategory(id, tx)
        await audit.record(
          {
            adminUserId: actor.id,
            action: 'DELETE',
            entityType: categoryEntity,
            entityId: id,
            metadata: { slug: current.slug },
            ipHash: actor.ipHash,
          },
          tx,
        )
      })
    },

    async reorderCategories(actor: Actor, ids: readonly string[]): Promise<void> {
      await transaction(async (tx) => {
        const unknown = findUnknownIds(ids, await repository.findExistingCategoryIds(ids, tx))
        if (unknown.length > 0) throw unknownIds('body.ids', 'Unknown category ids', unknown)
        await applyReorder(ids, (id, order) => repository.setCategorySortOrder(id, order, tx))
        await audit.record(
          {
            adminUserId: actor.id,
            action: 'UPDATE',
            entityType: categoryEntity,
            metadata: { fields: ['sortOrder'], count: ids.length },
            ipHash: actor.ipHash,
          },
          tx,
        )
      })
    },

    // Services

    async listServices(
      query: ListServicesQuery,
    ): Promise<{ items: ServiceAdminDto[]; total: number }> {
      const { items, total } = await repository.findServicePage({
        ...(query.q !== undefined && { q: query.q }),
        ...(query.categoryId !== undefined && { categoryId: query.categoryId }),
        ...(query.isActive !== undefined && { isActive: query.isActive }),
        ...(query.isFeatured !== undefined && { isFeatured: query.isFeatured }),
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      })
      return { items: items.map(toServiceAdminDto), total }
    },

    async getService(id: string): Promise<ServiceAdminDetailDto> {
      const row = await repository.findServiceDetail(id)
      if (row === null) throw notFoundService()
      return toServiceAdminDetailDto(row)
    },

    async createService(
      actor: Actor,
      input: CreateServiceBody,
    ): Promise<WithWarnings<ServiceAdminDto>> {
      await assertMediaExists({ imageId: input.imageId })
      assertSlugable(input.name, input.slug)
      const row = await transaction(async (tx) => {
        await requireCategoryForBody(input.categoryId, tx)
        const slug = await resolveSlug(
          input.slug,
          input.name,
          (candidate) => repository.serviceSlugTaken(candidate, undefined, tx),
          'service',
        )
        const created = await repository.createService(
          {
            categoryId: input.categoryId,
            name: input.name,
            slug,
            summary: input.summary,
            isFeatured: input.isFeatured,
            isActive: input.isActive,
            sortOrder: await repository.nextServiceSortOrder(input.categoryId, tx),
            ...definedFields({ description: input.description, imageId: input.imageId }),
          },
          tx,
        )
        await audit.record(
          {
            adminUserId: actor.id,
            action: 'CREATE',
            entityType: serviceEntity,
            entityId: created.id,
            metadata: { fields: Object.keys(definedFields(input)) },
            ipHash: actor.ipHash,
          },
          tx,
        )
        return created
      })
      return { data: toServiceAdminDto(row), warnings: warningsFor(row) }
    },

    /** Moving a service to another category puts it last there. */
    async updateService(
      actor: Actor,
      id: string,
      input: UpdateServiceBody,
    ): Promise<WithWarnings<ServiceAdminDto>> {
      await assertMediaExists({ imageId: input.imageId })
      const row = await transaction(async (tx) => {
        const current = await repository.findService(id, tx)
        if (current === null) throw notFoundService()
        if (
          input.slug !== undefined &&
          input.slug !== current.slug &&
          (await repository.serviceSlugTaken(input.slug, id, tx))
        ) {
          throw new ConflictError('This slug is already used by another service')
        }
        const changes: ServiceChanges = definedFields(input)
        if (input.categoryId !== undefined && input.categoryId !== current.categoryId) {
          await requireCategoryForBody(input.categoryId, tx)
          changes.sortOrder = await repository.nextServiceSortOrder(input.categoryId, tx)
        }
        const updated = await repository.updateService(id, changes, tx)
        await audit.record(
          {
            adminUserId: actor.id,
            action: 'UPDATE',
            entityType: serviceEntity,
            entityId: id,
            metadata: { fields: Object.keys(definedFields(input)) },
            ipHash: actor.ipHash,
          },
          tx,
        )
        return updated
      })
      return { data: toServiceAdminDto(row), warnings: warningsFor(row) }
    },

    /** Prices go with the service; testimonials and inquiries keep their rows (service set to NULL). */
    async removeService(actor: Actor, id: string): Promise<void> {
      await transaction(async (tx) => {
        const current = await repository.findService(id, tx)
        if (current === null) throw notFoundService()
        await repository.deleteService(id, tx)
        await audit.record(
          {
            adminUserId: actor.id,
            action: 'DELETE',
            entityType: serviceEntity,
            entityId: id,
            metadata: { slug: current.slug },
            ipHash: actor.ipHash,
          },
          tx,
        )
      })
    },

    async reorderServices(actor: Actor, categoryId: string, ids: readonly string[]): Promise<void> {
      await transaction(async (tx) => {
        if ((await repository.findCategory(categoryId, tx)) === null) throw notFoundCategory()
        const unknown = findUnknownIds(
          ids,
          await repository.findServiceIdsOfCategory(categoryId, ids, tx),
        )
        if (unknown.length > 0) {
          throw unknownIds('body.ids', 'Not services of this category', unknown)
        }
        await applyReorder(ids, (id, order) => repository.setServiceSortOrder(id, order, tx))
        await audit.record(
          {
            adminUserId: actor.id,
            action: 'UPDATE',
            entityType: categoryEntity,
            entityId: categoryId,
            metadata: { fields: ['serviceOrder'], count: ids.length },
            ipHash: actor.ipHash,
          },
          tx,
        )
      })
    },

    // Prices

    async listPrices(serviceId: string): Promise<PriceAdminDto[]> {
      if ((await repository.findService(serviceId)) === null) throw notFoundService()
      return (await repository.findPrices(serviceId)).map(toPriceAdminDto)
    },

    async createPrice(
      actor: Actor,
      serviceId: string,
      input: CreatePriceBody,
    ): Promise<WithWarnings<PriceAdminDto>> {
      const { row, service } = await transaction(async (tx) => {
        if ((await repository.findService(serviceId, tx)) === null) throw notFoundService()
        if (await repository.priceLabelTaken(serviceId, input.label, undefined, tx)) {
          throw new ConflictError('This service already has a price with this label')
        }
        const created = await repository.createPrice(
          serviceId,
          {
            label: input.label,
            unit: input.unit,
            price: input.price,
            isStartingPrice: input.isStartingPrice,
            isActive: input.isActive,
            sortOrder: await repository.nextPriceSortOrder(serviceId, tx),
            ...definedFields({
              minQuantity: input.minQuantity,
              turnaroundHours: input.turnaroundHours,
              note: input.note,
            }),
          },
          tx,
        )
        await audit.record(
          {
            adminUserId: actor.id,
            action: 'CREATE',
            entityType: priceEntity,
            entityId: created.id,
            metadata: { fields: Object.keys(definedFields(input)), serviceId },
            ipHash: actor.ipHash,
          },
          tx,
        )
        return { row: created, service: await repository.findService(serviceId, tx) }
      })
      return {
        data: toPriceAdminDto(row),
        warnings: service === null ? [] : warningsFor(service),
      }
    },

    async updatePrice(
      actor: Actor,
      id: string,
      input: UpdatePriceBody,
    ): Promise<WithWarnings<PriceAdminDto>> {
      const changes = definedFields(input) as PriceChanges
      const { row, service } = await transaction(async (tx) => {
        const current = await repository.findPrice(id, tx)
        if (current === null) throw notFoundPrice()
        if (
          input.label !== undefined &&
          input.label.toLowerCase() !== current.label.toLowerCase() &&
          (await repository.priceLabelTaken(current.serviceId, input.label, id, tx))
        ) {
          throw new ConflictError('This service already has a price with this label')
        }
        const updated = await repository.updatePrice(id, changes, tx)
        await audit.record(
          {
            adminUserId: actor.id,
            action: 'UPDATE',
            entityType: priceEntity,
            entityId: id,
            metadata: { fields: Object.keys(changes), serviceId: current.serviceId },
            ipHash: actor.ipHash,
          },
          tx,
        )
        return { row: updated, service: await repository.findService(current.serviceId, tx) }
      })
      return {
        data: toPriceAdminDto(row),
        warnings: service === null ? [] : warningsFor(service),
      }
    },

    async removePrice(actor: Actor, id: string): Promise<void> {
      await transaction(async (tx) => {
        const current = await repository.findPrice(id, tx)
        if (current === null) throw notFoundPrice()
        await repository.deletePrice(id, tx)
        await audit.record(
          {
            adminUserId: actor.id,
            action: 'DELETE',
            entityType: priceEntity,
            entityId: id,
            metadata: { serviceId: current.serviceId },
            ipHash: actor.ipHash,
          },
          tx,
        )
      })
    },

    async reorderPrices(actor: Actor, serviceId: string, ids: readonly string[]): Promise<void> {
      await transaction(async (tx) => {
        if ((await repository.findService(serviceId, tx)) === null) throw notFoundService()
        const unknown = findUnknownIds(
          ids,
          await repository.findPriceIdsOfService(serviceId, ids, tx),
        )
        if (unknown.length > 0) {
          throw unknownIds('body.ids', 'Not prices of this service', unknown)
        }
        await applyReorder(ids, (id, order) => repository.setPriceSortOrder(id, order, tx))
        await audit.record(
          {
            adminUserId: actor.id,
            action: 'UPDATE',
            entityType: serviceEntity,
            entityId: serviceId,
            metadata: { fields: ['priceOrder'], count: ids.length },
            ipHash: actor.ipHash,
          },
          tx,
        )
      })
    },
  }
}

export type CatalogAdminService = ReturnType<typeof createCatalogAdminService>
