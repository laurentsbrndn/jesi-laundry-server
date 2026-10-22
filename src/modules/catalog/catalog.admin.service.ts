import type { Actor } from '../../core/auth/actor.js'
import type { TransactionRunner } from '../../core/db/transaction.js'
import { ConflictError, NotFoundError, ValidationError } from '../../core/errors/app-error.js'
import { assertNotDefaultLocale, defaultText, translationLocales } from '../../core/i18n/admin.js'
import { defaultTranslation } from '../../core/i18n/pick.js'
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

  /** A price label must be unique within its service, per language (letter case ignored). */
  async function assertLabelsFree(
    serviceId: string,
    translations: Record<string, { label: string }>,
    exceptId: string | undefined,
    tx: Tx,
  ): Promise<void> {
    for (const [locale, text] of Object.entries(translations)) {
      if (await repository.priceLabelTaken(serviceId, locale, text.label, exceptId, tx)) {
        throw new ConflictError(`This service already has a price with this label in "${locale}"`)
      }
    }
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
      const name = defaultText(input.translations).name
      assertSlugable(name, input.slug)
      const row = await transaction(async (tx) => {
        const slug = await resolveSlug(
          input.slug,
          name,
          (candidate) => repository.categorySlugTaken(candidate, undefined, tx),
          'category',
        )
        const created = await repository.createCategory(
          {
            slug,
            isActive: input.isActive,
            sortOrder: await repository.nextCategorySortOrder(tx),
            translations: input.translations,
          },
          tx,
        )
        await audit.record(
          {
            adminUserId: actor.id,
            action: 'CREATE',
            entityType: categoryEntity,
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
      return toCategoryAdminDto(row)
    },

    async updateCategory(
      actor: Actor,
      id: string,
      input: UpdateCategoryBody,
    ): Promise<CategoryAdminDto> {
      const { translations, ...scalars } = input
      const changes = definedFields(scalars) as CategoryChanges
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
        const updated = await repository.updateCategory(id, changes, translations, tx)
        await audit.record(
          {
            adminUserId: actor.id,
            action: 'UPDATE',
            entityType: categoryEntity,
            entityId: id,
            metadata: {
              fields: Object.keys(changes),
              locales: translationLocales(translations),
            },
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
            blocking.map((service) => ({
              type: 'service',
              id: service.id,
              name: defaultTranslation(service.translations)?.name ?? '',
            })),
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
      const name = defaultText(input.translations).name
      assertSlugable(name, input.slug)
      const row = await transaction(async (tx) => {
        await requireCategoryForBody(input.categoryId, tx)
        const slug = await resolveSlug(
          input.slug,
          name,
          (candidate) => repository.serviceSlugTaken(candidate, undefined, tx),
          'service',
        )
        const created = await repository.createService(
          {
            categoryId: input.categoryId,
            slug,
            isFeatured: input.isFeatured,
            isActive: input.isActive,
            sortOrder: await repository.nextServiceSortOrder(input.categoryId, tx),
            translations: input.translations,
            ...definedFields({ imageId: input.imageId }),
          },
          tx,
        )
        await audit.record(
          {
            adminUserId: actor.id,
            action: 'CREATE',
            entityType: serviceEntity,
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
        const { translations, ...scalars } = input
        const changes: ServiceChanges = definedFields(scalars)
        if (input.categoryId !== undefined && input.categoryId !== current.categoryId) {
          await requireCategoryForBody(input.categoryId, tx)
          changes.sortOrder = await repository.nextServiceSortOrder(input.categoryId, tx)
        }
        const updated = await repository.updateService(id, changes, translations, tx)
        await audit.record(
          {
            adminUserId: actor.id,
            action: 'UPDATE',
            entityType: serviceEntity,
            entityId: id,
            metadata: {
              fields: Object.keys(definedFields(scalars)),
              locales: translationLocales(translations),
            },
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
        await assertLabelsFree(serviceId, input.translations, undefined, tx)
        const created = await repository.createPrice(
          serviceId,
          {
            unit: input.unit,
            price: input.price,
            isStartingPrice: input.isStartingPrice,
            isActive: input.isActive,
            sortOrder: await repository.nextPriceSortOrder(serviceId, tx),
            translations: input.translations,
            ...definedFields({
              minQuantity: input.minQuantity,
              turnaroundHours: input.turnaroundHours,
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
            metadata: {
              fields: Object.keys(definedFields(input)),
              locales: translationLocales(input.translations),
              serviceId,
            },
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
      const { translations, ...scalars } = input
      const changes = definedFields(scalars) as PriceChanges
      const { row, service } = await transaction(async (tx) => {
        const current = await repository.findPrice(id, tx)
        if (current === null) throw notFoundPrice()
        if (translations !== undefined) {
          await assertLabelsFree(current.serviceId, translations, id, tx)
        }
        const updated = await repository.updatePrice(id, changes, translations, tx)
        await audit.record(
          {
            adminUserId: actor.id,
            action: 'UPDATE',
            entityType: priceEntity,
            entityId: id,
            metadata: {
              fields: Object.keys(changes),
              locales: translationLocales(translations),
              serviceId: current.serviceId,
            },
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

    async removeCategoryTranslation(actor: Actor, id: string, locale: string): Promise<void> {
      assertNotDefaultLocale(locale)
      await transaction(async (tx) => {
        if ((await repository.findCategory(id, tx)) === null) throw notFoundCategory()
        if ((await repository.deleteCategoryTranslation(id, locale, tx)) === 0) {
          throw new NotFoundError('Translation not found')
        }
        await audit.record(
          {
            adminUserId: actor.id,
            action: 'UPDATE',
            entityType: categoryEntity,
            entityId: id,
            metadata: { fields: ['translations'], removedLocale: locale },
            ipHash: actor.ipHash,
          },
          tx,
        )
      })
    },

    async removeServiceTranslation(actor: Actor, id: string, locale: string): Promise<void> {
      assertNotDefaultLocale(locale)
      await transaction(async (tx) => {
        if ((await repository.findService(id, tx)) === null) throw notFoundService()
        if ((await repository.deleteServiceTranslation(id, locale, tx)) === 0) {
          throw new NotFoundError('Translation not found')
        }
        await audit.record(
          {
            adminUserId: actor.id,
            action: 'UPDATE',
            entityType: serviceEntity,
            entityId: id,
            metadata: { fields: ['translations'], removedLocale: locale },
            ipHash: actor.ipHash,
          },
          tx,
        )
      })
    },

    async removePriceTranslation(actor: Actor, id: string, locale: string): Promise<void> {
      assertNotDefaultLocale(locale)
      await transaction(async (tx) => {
        if ((await repository.findPrice(id, tx)) === null) throw notFoundPrice()
        if ((await repository.deletePriceTranslation(id, locale, tx)) === 0) {
          throw new NotFoundError('Translation not found')
        }
        await audit.record(
          {
            adminUserId: actor.id,
            action: 'UPDATE',
            entityType: priceEntity,
            entityId: id,
            metadata: { fields: ['translations'], removedLocale: locale },
            ipHash: actor.ipHash,
          },
          tx,
        )
      })
    },
  }
}

export type CatalogAdminService = ReturnType<typeof createCatalogAdminService>
