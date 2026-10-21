import { whatsappUrl } from '../../core/utils/whatsapp-url.js'
import type { MailMessage } from '../../core/mail/mailer.js'
import type { CreateInquiryBody } from './inquiries.schema.js'

const TYPE_LABELS: Record<CreateInquiryBody['type'], string> = {
  GENERAL: 'Pertanyaan umum',
  PICKUP_REQUEST: 'Permintaan jemput',
  PRICE_QUESTION: 'Tanya harga',
  COMPLAINT: 'Keluhan',
}

const MAX_SUBJECT_LENGTH = 150

const jakartaTime = new Intl.DateTimeFormat('id-ID', {
  timeZone: 'Asia/Jakarta',
  dateStyle: 'full',
  timeStyle: 'short',
})

export interface NotificationInput {
  id: string
  createdAt: Date
  body: CreateInquiryBody
}

/**
 * Plain-text notification for the owner. No HTML (nothing to inject into) and no IP address. The
 * subject is a single line even if the submitted name contained line breaks.
 */
export function buildInquiryNotification(
  { id, createdAt, body }: NotificationInput,
  to: string[],
): MailMessage {
  const subject = `[Jesi Laundry] ${TYPE_LABELS[body.type]}: ${body.name}`
    .replace(/[\r\n]+/g, ' ')
    .slice(0, MAX_SUBJECT_LENGTH)

  const lines = [
    `Ada ${TYPE_LABELS[body.type].toLowerCase()} baru dari website.`,
    '',
    `Nama: ${body.name}`,
    `Telepon: ${body.phone}`,
    `WhatsApp: ${whatsappUrl(body.phone)}`,
    ...(body.email === undefined ? [] : [`Email: ${body.email}`]),
    ...(body.serviceSlug === undefined ? [] : [`Layanan: ${body.serviceSlug}`]),
    ...(body.outletSlug === undefined ? [] : [`Outlet: ${body.outletSlug}`]),
    ...(body.pickupAddress === undefined ? [] : [`Alamat jemput: ${body.pickupAddress}`]),
    ...(body.preferredPickupAt === undefined
      ? []
      : [`Waktu jemput (WIB): ${jakartaTime.format(body.preferredPickupAt)}`]),
    '',
    'Pesan:',
    body.message,
    '',
    `Dikirim: ${jakartaTime.format(createdAt)} WIB`,
    `ID: ${id}`,
  ]

  return {
    to,
    subject,
    text: lines.join('\n'),
    ...(body.email !== undefined && { replyTo: body.email }),
    idempotencyKey: `inquiry/${id}`,
  }
}
