import { defaultTranslation } from '../../core/i18n/pick.js'
import type { InquiryAdminRow } from './inquiries.admin.repository.js'

export interface InquiryAdminDto {
  id: string
  type: string
  status: string
  name: string
  /** E.164, e.g. "+6281234567890". */
  phone: string
  email: string | null
  message: string
  pickupAddress: string | null
  /** ISO 8601 UTC. */
  preferredPickupAt: string | null
  service: { id: string; name: string; slug: string } | null
  outlet: { id: string; name: string; slug: string } | null
  adminNote: string | null
  /** The admin who last changed the status or note. */
  handledBy: { id: string; name: string } | null
  /** When the owner's email notification was sent, if it was. */
  notifiedAt: string | null
  createdAt: string
  updatedAt: string
}

export function toInquiryAdminDto(row: InquiryAdminRow): InquiryAdminDto {
  return {
    id: row.id,
    type: row.type,
    status: row.status,
    name: row.name,
    phone: row.phone,
    email: row.email,
    message: row.message,
    pickupAddress: row.pickupAddress,
    preferredPickupAt: row.preferredPickupAt?.toISOString() ?? null,
    service:
      row.service === null
        ? null
        : {
            id: row.service.id,
            name: defaultTranslation(row.service.translations)?.name ?? '',
            slug: row.service.slug,
          },
    outlet: row.outlet,
    adminNote: row.adminNote,
    handledBy: row.handledBy,
    notifiedAt: row.notifiedAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }
}
