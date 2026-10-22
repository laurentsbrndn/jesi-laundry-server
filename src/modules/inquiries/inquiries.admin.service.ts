import type { Actor } from '../../core/auth/actor.js'
import type { TransactionRunner } from '../../core/db/transaction.js'
import { NotFoundError } from '../../core/errors/app-error.js'
import { phoneSearchFragment } from '../../core/utils/phone.js'
import type { AuditService } from '../audit/index.js'
import { toInquiryAdminDto, type InquiryAdminDto } from './inquiries.admin.mapper.js'
import type { InquiriesAdminRepository, InquiryChanges } from './inquiries.admin.repository.js'
import type { ListInquiriesQuery, UpdateInquiryBody } from './inquiries.admin.schema.js'

interface InquiriesAdminServiceDeps {
  repository: InquiriesAdminRepository
  audit: Pick<AuditService, 'record'>
  transaction: TransactionRunner
}

export function createInquiriesAdminService({
  repository,
  audit,
  transaction,
}: InquiriesAdminServiceDeps) {
  const entityType = 'inquiry'
  const notFound = () => new NotFoundError('Inquiry not found')

  return {
    async list(query: ListInquiriesQuery): Promise<{ items: InquiryAdminDto[]; total: number }> {
      const phoneFragment = query.q === undefined ? null : phoneSearchFragment(query.q)
      const { items, total } = await repository.findPage({
        ...(query.status !== undefined && { status: query.status }),
        ...(query.type !== undefined && { type: query.type }),
        ...(query.serviceId !== undefined && { serviceId: query.serviceId }),
        ...(query.outletId !== undefined && { outletId: query.outletId }),
        ...(query.from !== undefined && { from: query.from }),
        ...(query.to !== undefined && { to: query.to }),
        ...(query.q !== undefined && { q: query.q }),
        ...(phoneFragment !== null && { phoneFragment }),
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      })
      return { items: items.map(toInquiryAdminDto), total }
    },

    /** Reading never changes anything: there is no automatic "read" status. */
    async get(id: string): Promise<InquiryAdminDto> {
      const row = await repository.find(id)
      if (row === null) throw notFound()
      return toInquiryAdminDto(row)
    },

    /**
     * Changes the status and/or the note. The admin who actually changes something becomes
     * `handledBy`; a request that changes nothing writes nothing (no audit row, same `handledBy`).
     */
    async update(actor: Actor, id: string, input: UpdateInquiryBody): Promise<InquiryAdminDto> {
      const row = await transaction(async (tx) => {
        const current = await repository.find(id, tx)
        if (current === null) throw notFound()

        const statusChanged = input.status !== undefined && input.status !== current.status
        const noteChanged = input.adminNote !== undefined && input.adminNote !== current.adminNote
        if (!statusChanged && !noteChanged) return current

        const changes: InquiryChanges = {
          handledById: actor.id,
          ...(statusChanged && input.status !== undefined && { status: input.status }),
          ...(noteChanged && input.adminNote !== undefined && { adminNote: input.adminNote }),
        }
        const updated = await repository.update(id, changes, tx)
        await audit.record(
          {
            adminUserId: actor.id,
            action: 'UPDATE',
            entityType,
            entityId: id,
            // The status is an enum, not personal data; the note and the visitor's text never go here.
            metadata: {
              fields: [...(statusChanged ? ['status'] : []), ...(noteChanged ? ['adminNote'] : [])],
              ...(statusChanged &&
                input.status !== undefined && {
                  statusFrom: current.status,
                  statusTo: input.status,
                }),
            },
            ipHash: actor.ipHash,
          },
          tx,
        )
        return updated
      })
      return toInquiryAdminDto(row)
    },

    /** Permanent. The audit row keeps the status only: no name, phone, email, or message. */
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
            metadata: { status: current.status },
            ipHash: actor.ipHash,
          },
          tx,
        )
      })
    },
  }
}

export type InquiriesAdminService = ReturnType<typeof createInquiriesAdminService>
