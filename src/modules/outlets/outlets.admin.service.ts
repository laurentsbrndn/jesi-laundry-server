import type { Actor } from '../../core/auth/actor.js'
import type { TransactionRunner } from '../../core/db/transaction.js'
import { ConflictError, NotFoundError, ValidationError } from '../../core/errors/app-error.js'
import { isInsideIndonesia } from '../../core/utils/coordinates.js'
import { definedFields } from '../../core/utils/object.js'
import { applyReorder, findUnknownIds } from '../../core/utils/reorder.js'
import { slugify, uniqueSlug } from '../../core/utils/slug.js'
import type { AuditService } from '../audit/index.js'
import type { AssertMediaExists } from '../media/index.js'
import {
  toOutletAdminDetailDto,
  toOutletAdminDto,
  toServiceAreaAdminDto,
  type OutletAdminDetailDto,
  type OutletAdminDto,
  type ServiceAreaAdminDto,
} from './outlets.admin.mapper.js'
import type { OutletChanges, OutletsAdminRepository } from './outlets.admin.repository.js'
import type {
  CreateOutletBody,
  CreateServiceAreaBody,
  OperatingHoursBody,
  UpdateOutletBody,
  UpdateServiceAreaBody,
} from './outlets.admin.schema.js'

interface OutletsAdminServiceDeps {
  repository: OutletsAdminRepository
  audit: Pick<AuditService, 'record'>
  transaction: TransactionRunner
  assertMediaExists: AssertMediaExists
}

export interface Warning {
  field: string
  message: string
}

export interface WithWarnings<T> {
  data: T
  warnings: Warning[]
}

const OUTSIDE_INDONESIA: Warning = {
  field: 'latitude,longitude',
  message:
    'These coordinates are outside Indonesia. Check that latitude and longitude are not swapped.',
}

export function createOutletsAdminService({
  repository,
  audit,
  transaction,
  assertMediaExists,
}: OutletsAdminServiceDeps) {
  const outletEntity = 'outlet'
  const areaEntity = 'service_area'

  async function requireOutletId(id: string, tx: Parameters<Parameters<TransactionRunner>[0]>[0]) {
    if ((await repository.findSummary(id, tx)) === null) throw new NotFoundError('Outlet not found')
  }

  return {
    async list(query: {
      q?: string | undefined
      isActive?: boolean | undefined
      page: number
      pageSize: number
    }): Promise<{ items: OutletAdminDto[]; total: number }> {
      const { items, total } = await repository.findPage({
        ...(query.q !== undefined && { q: query.q }),
        ...(query.isActive !== undefined && { isActive: query.isActive }),
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      })
      return { items: items.map(toOutletAdminDto), total }
    },

    async get(id: string): Promise<OutletAdminDetailDto> {
      const row = await repository.findDetail(id)
      if (row === null) throw new NotFoundError('Outlet not found')
      return toOutletAdminDetailDto(row)
    },

    /** A new outlet becomes primary when it is active and no primary exists yet. */
    async create(actor: Actor, input: CreateOutletBody): Promise<WithWarnings<OutletAdminDto>> {
      await assertMediaExists({ photoId: input.photoId })
      const baseSlug = input.slug ?? slugify(input.name)
      if (baseSlug === '') {
        throw new ValidationError([
          { path: 'body.name', message: 'The name must contain letters or digits', code: 'custom' },
        ])
      }

      const row = await transaction(async (tx) => {
        let slug = baseSlug
        if (input.slug !== undefined) {
          if (await repository.slugTaken(slug, undefined, tx)) {
            throw new ConflictError('This slug is already used by another outlet')
          }
        } else {
          slug = await uniqueSlug(baseSlug, (candidate) =>
            repository.slugTaken(candidate, undefined, tx),
          )
        }
        const isPrimary = input.isActive && !(await repository.hasPrimary(tx))
        const created = await repository.create(
          {
            name: input.name,
            slug,
            addressLine: input.addressLine,
            district: input.district,
            city: input.city,
            province: input.province,
            latitude: input.latitude,
            longitude: input.longitude,
            isActive: input.isActive,
            isPrimary,
            sortOrder: await repository.nextSortOrder(tx),
            ...definedFields({
              village: input.village,
              postalCode: input.postalCode,
              googlePlaceId: input.googlePlaceId,
              googleMapsUrl: input.googleMapsUrl,
              phone: input.phone,
              whatsappNumber: input.whatsappNumber,
              photoId: input.photoId,
            }),
          },
          tx,
        )
        await audit.record(
          {
            adminUserId: actor.id,
            action: 'CREATE',
            entityType: outletEntity,
            entityId: created.id,
            metadata: { fields: Object.keys(definedFields(input)), isPrimary },
            ipHash: actor.ipHash,
          },
          tx,
        )
        return created
      })
      return {
        data: toOutletAdminDto(row),
        warnings: isInsideIndonesia(row.latitude, row.longitude) ? [] : [OUTSIDE_INDONESIA],
      }
    },

    async update(
      actor: Actor,
      id: string,
      input: UpdateOutletBody,
    ): Promise<WithWarnings<OutletAdminDto>> {
      await assertMediaExists({ photoId: input.photoId })
      const changes = definedFields(input) as OutletChanges

      const row = await transaction(async (tx) => {
        const current = await repository.findSummary(id, tx)
        if (current === null) throw new NotFoundError('Outlet not found')
        if (current.isPrimary && input.isActive === false) {
          throw new ConflictError(
            'The primary outlet cannot be deactivated. Make another outlet primary first.',
          )
        }
        if (
          input.slug !== undefined &&
          input.slug !== current.slug &&
          (await repository.slugTaken(input.slug, id, tx))
        ) {
          throw new ConflictError('This slug is already used by another outlet')
        }
        const updated = await repository.update(id, changes, tx)
        await audit.record(
          {
            adminUserId: actor.id,
            action: 'UPDATE',
            entityType: outletEntity,
            entityId: id,
            metadata: { fields: Object.keys(changes) },
            ipHash: actor.ipHash,
          },
          tx,
        )
        return updated
      })
      const movedCoordinates = input.latitude !== undefined || input.longitude !== undefined
      return {
        data: toOutletAdminDto(row),
        warnings:
          movedCoordinates && !isInsideIndonesia(row.latitude, row.longitude)
            ? [OUTSIDE_INDONESIA]
            : [],
      }
    },

    async remove(actor: Actor, id: string): Promise<void> {
      await transaction(async (tx) => {
        const current = await repository.findSummary(id, tx)
        if (current === null) throw new NotFoundError('Outlet not found')
        if (current.isPrimary) {
          throw new ConflictError(
            'The primary outlet cannot be deleted. Make another outlet primary first.',
          )
        }
        await repository.delete(id, tx)
        await audit.record(
          {
            adminUserId: actor.id,
            action: 'DELETE',
            entityType: outletEntity,
            entityId: id,
            metadata: { slug: current.slug },
            ipHash: actor.ipHash,
          },
          tx,
        )
      })
    },

    /** Moves the primary flag to this outlet in one transaction, so there is never none or two. */
    async setPrimary(actor: Actor, id: string): Promise<OutletAdminDto> {
      const row = await transaction(async (tx) => {
        const current = await repository.findSummary(id, tx)
        if (current === null) throw new NotFoundError('Outlet not found')
        if (!current.isActive)
          throw new ConflictError('An inactive outlet cannot be the primary outlet')
        if (current.isPrimary) return current

        await repository.clearPrimary(tx)
        await repository.markPrimary(id, tx)
        await audit.record(
          {
            adminUserId: actor.id,
            action: 'UPDATE',
            entityType: outletEntity,
            entityId: id,
            metadata: { fields: ['isPrimary'] },
            ipHash: actor.ipHash,
          },
          tx,
        )
        return { ...current, isPrimary: true }
      })
      return toOutletAdminDto(row)
    },

    async replaceOperatingHours(
      actor: Actor,
      id: string,
      input: OperatingHoursBody,
    ): Promise<OutletAdminDetailDto> {
      const row = await transaction(async (tx) => {
        await requireOutletId(id, tx)
        await repository.replaceHours(id, input.hours, tx)
        await audit.record(
          {
            adminUserId: actor.id,
            action: 'UPDATE',
            entityType: outletEntity,
            entityId: id,
            metadata: { fields: ['operatingHours'] },
            ipHash: actor.ipHash,
          },
          tx,
        )
        return repository.findDetail(id, tx)
      })
      if (row === null) throw new NotFoundError('Outlet not found')
      return toOutletAdminDetailDto(row)
    },

    async reorder(actor: Actor, ids: readonly string[]): Promise<void> {
      await transaction(async (tx) => {
        const unknown = findUnknownIds(ids, await repository.findExistingIds(ids, tx))
        if (unknown.length > 0) {
          throw new ValidationError([
            {
              path: 'body.ids',
              message: `Unknown outlet ids: ${unknown.join(', ')}`,
              code: 'custom',
            },
          ])
        }
        await applyReorder(ids, (id, order) => repository.setSortOrder(id, order, tx))
        await audit.record(
          {
            adminUserId: actor.id,
            action: 'UPDATE',
            entityType: outletEntity,
            metadata: { fields: ['sortOrder'], count: ids.length },
            ipHash: actor.ipHash,
          },
          tx,
        )
      })
    },

    // Service areas

    async listAreas(outletId: string): Promise<ServiceAreaAdminDto[]> {
      if ((await repository.findSummary(outletId)) === null)
        throw new NotFoundError('Outlet not found')
      return (await repository.findAreas(outletId)).map(toServiceAreaAdminDto)
    },

    async createArea(
      actor: Actor,
      outletId: string,
      input: CreateServiceAreaBody,
    ): Promise<ServiceAreaAdminDto> {
      const row = await transaction(async (tx) => {
        await requireOutletId(outletId, tx)
        if (await repository.areaNameTaken(outletId, input.name, undefined, tx)) {
          throw new ConflictError('This outlet already has a service area with this name')
        }
        const created = await repository.createArea(
          outletId,
          {
            name: input.name,
            deliveryFee: input.deliveryFee,
            isActive: input.isActive,
            ...(input.freeDeliveryMinOrder !== undefined && {
              freeDeliveryMinOrder: input.freeDeliveryMinOrder,
            }),
            sortOrder: await repository.nextAreaSortOrder(outletId, tx),
          },
          tx,
        )
        await audit.record(
          {
            adminUserId: actor.id,
            action: 'CREATE',
            entityType: areaEntity,
            entityId: created.id,
            metadata: { fields: Object.keys(definedFields(input)), outletId },
            ipHash: actor.ipHash,
          },
          tx,
        )
        return created
      })
      return toServiceAreaAdminDto(row)
    },

    async updateArea(
      actor: Actor,
      id: string,
      input: UpdateServiceAreaBody,
    ): Promise<ServiceAreaAdminDto> {
      const changes = definedFields(input)
      const row = await transaction(async (tx) => {
        const current = await repository.findArea(id, tx)
        if (current === null) throw new NotFoundError('Service area not found')
        if (
          input.name !== undefined &&
          input.name !== current.name &&
          (await repository.areaNameTaken(current.outletId, input.name, id, tx))
        ) {
          throw new ConflictError('This outlet already has a service area with this name')
        }
        const updated = await repository.updateArea(id, changes, tx)
        await audit.record(
          {
            adminUserId: actor.id,
            action: 'UPDATE',
            entityType: areaEntity,
            entityId: id,
            metadata: { fields: Object.keys(changes), outletId: current.outletId },
            ipHash: actor.ipHash,
          },
          tx,
        )
        return updated
      })
      return toServiceAreaAdminDto(row)
    },

    async removeArea(actor: Actor, id: string): Promise<void> {
      await transaction(async (tx) => {
        const current = await repository.findArea(id, tx)
        if (current === null) throw new NotFoundError('Service area not found')
        await repository.deleteArea(id, tx)
        await audit.record(
          {
            adminUserId: actor.id,
            action: 'DELETE',
            entityType: areaEntity,
            entityId: id,
            metadata: { outletId: current.outletId },
            ipHash: actor.ipHash,
          },
          tx,
        )
      })
    },

    /** The ids must all be service areas of this outlet; areas of other outlets are refused. */
    async reorderAreas(actor: Actor, outletId: string, ids: readonly string[]): Promise<void> {
      await transaction(async (tx) => {
        await requireOutletId(outletId, tx)
        const unknown = findUnknownIds(ids, await repository.findAreaIdsOfOutlet(outletId, ids, tx))
        if (unknown.length > 0) {
          throw new ValidationError([
            {
              path: 'body.ids',
              message: `Not service areas of this outlet: ${unknown.join(', ')}`,
              code: 'custom',
            },
          ])
        }
        await applyReorder(ids, (id, order) => repository.setAreaSortOrder(id, order, tx))
        await audit.record(
          {
            adminUserId: actor.id,
            action: 'UPDATE',
            entityType: outletEntity,
            entityId: outletId,
            metadata: { fields: ['serviceAreaOrder'], count: ids.length },
            ipHash: actor.ipHash,
          },
          tx,
        )
      })
    },
  }
}

export type OutletsAdminService = ReturnType<typeof createOutletsAdminService>
