import type { Actor } from '../../core/auth/actor.js'
import type { TransactionRunner } from '../../core/db/transaction.js'
import { NotFoundError, ValidationError } from '../../core/errors/app-error.js'
import type { AuditService } from '../audit/index.js'
import type { AssertMediaExists } from '../media/index.js'
import {
  toBusinessProfileAdminDto,
  type BusinessProfileAdminDto,
} from './business-profile.admin.mapper.js'
import type {
  BusinessProfileAdminRepository,
  BusinessProfileChanges,
} from './business-profile.admin.repository.js'
import type { UpdateBusinessProfileBody } from './business-profile.admin.schema.js'

interface BusinessProfileAdminServiceDeps {
  repository: BusinessProfileAdminRepository
  audit: Pick<AuditService, 'record'>
  transaction: TransactionRunner
  assertMediaExists: AssertMediaExists
}

/** Drops keys that were not sent, so only the given fields are written. */
function definedFields(input: UpdateBusinessProfileBody): BusinessProfileChanges {
  return Object.fromEntries(Object.entries(input).filter(([, value]) => value !== undefined))
}

export function createBusinessProfileAdminService({
  repository,
  audit,
  transaction,
  assertMediaExists,
}: BusinessProfileAdminServiceDeps) {
  return {
    async get(): Promise<BusinessProfileAdminDto> {
      const row = await repository.find()
      if (row === null) throw new NotFoundError('Business profile is not set up')
      return toBusinessProfileAdminDto(row)
    },

    /** Partial update. The first call creates the row and then needs a name and a WhatsApp number. */
    async update(actor: Actor, input: UpdateBusinessProfileBody): Promise<BusinessProfileAdminDto> {
      const changes = definedFields(input)
      await assertMediaExists({ logoId: input.logoId, ogImageId: input.ogImageId })

      const row = await transaction(async (tx) => {
        const current = await repository.find(tx)
        let saved: Awaited<ReturnType<typeof repository.update>>

        if (current === null) {
          const { name, whatsappNumber } = changes
          if (name === undefined || whatsappNumber === undefined) {
            throw new ValidationError(
              [
                ...(name === undefined ? ['name'] : []),
                ...(whatsappNumber === undefined ? ['whatsappNumber'] : []),
              ].map((field) => ({
                path: `body.${field}`,
                message: 'Required while the business profile does not exist yet',
                code: 'custom',
              })),
            )
          }
          saved = await repository.create({ ...changes, name, whatsappNumber }, tx)
        } else {
          saved = await repository.update(changes, tx)
        }

        await audit.record(
          {
            adminUserId: actor.id,
            action: current === null ? 'CREATE' : 'UPDATE',
            entityType: 'business_profile',
            entityId: '1',
            metadata: { fields: Object.keys(changes) },
            ipHash: actor.ipHash,
          },
          tx,
        )
        return saved
      })
      return toBusinessProfileAdminDto(row)
    },
  }
}

export type BusinessProfileAdminService = ReturnType<typeof createBusinessProfileAdminService>
