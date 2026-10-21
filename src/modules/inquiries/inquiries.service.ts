import type { Logger } from 'pino'
import type { TurnstileVerifier } from '../../core/bot/turnstile.js'
import { BotCheckFailedError, ValidationError } from '../../core/errors/app-error.js'
import type { BackgroundRunner } from '../../core/http/background.js'
import type { Mailer } from '../../core/mail/mailer.js'
import { buildInquiryNotification } from './inquiries.notification.js'
import type { InquiriesRepository } from './inquiries.repository.js'
import type { CreateInquiryBody } from './inquiries.schema.js'

const MAX_USER_AGENT_LENGTH = 512

export interface InquiryContext {
  /** Raw client IP: only used for the Turnstile check, never stored. */
  ip: string
  ipHash: string
  userAgent?: string | undefined
}

interface InquiriesServiceDeps {
  repository: InquiriesRepository
  turnstile: TurnstileVerifier
  /** Null when mail is not configured (allowed outside production). */
  mailer: Mailer | null
  notifyTo: string[]
  background: BackgroundRunner
  lookups: {
    serviceIdBySlug: (slug: string) => Promise<string | null>
    outletIdBySlug: (slug: string) => Promise<string | null>
  }
  clock?: () => Date
  logger: Logger
}

export function createInquiriesService({
  repository,
  turnstile,
  mailer,
  notifyTo,
  background,
  lookups,
  clock = () => new Date(),
  logger,
}: InquiriesServiceDeps) {
  /** Sends the owner notification. Never rejects: failures are logged and leave notifiedAt null. */
  async function notify(id: string, createdAt: Date, body: CreateInquiryBody): Promise<void> {
    if (mailer === null) return
    try {
      await mailer.send(buildInquiryNotification({ id, createdAt, body }, notifyTo))
    } catch (error) {
      logger.error({ err: error, inquiryId: id }, 'Inquiry notification email failed')
      return
    }
    try {
      await repository.markNotified(id, clock())
    } catch (error) {
      logger.error({ err: error, inquiryId: id }, 'Could not record the inquiry notification time')
    }
  }

  return {
    async create(body: CreateInquiryBody, context: InquiryContext): Promise<{ id: string }> {
      const userAgent = context.userAgent?.slice(0, MAX_USER_AGENT_LENGTH)
      const base = {
        type: body.type,
        name: body.name,
        phone: body.phone,
        message: body.message,
        ipHash: context.ipHash,
        ...(body.email !== undefined && { email: body.email }),
        ...(userAgent !== undefined && userAgent !== '' && { userAgent }),
      }

      // Honeypot: answer like a success so bots learn nothing, keep the row as SPAM for review, and
      // skip Turnstile, lookups, and email.
      if (body.website !== undefined && body.website.trim() !== '') {
        const spam = await repository.create({ ...base, status: 'SPAM' })
        logger.info({ inquiryId: spam.id }, 'Inquiry stored as spam (honeypot filled)')
        return { id: spam.id }
      }

      const humanVerified = await turnstile.verify({
        token: body.turnstileToken ?? '',
        ip: context.ip,
      })
      if (!humanVerified) throw new BotCheckFailedError()

      const [serviceId, outletId] = await Promise.all([
        body.serviceSlug === undefined ? undefined : lookups.serviceIdBySlug(body.serviceSlug),
        body.outletSlug === undefined ? undefined : lookups.outletIdBySlug(body.outletSlug),
      ])
      const unknown = [
        ...(body.serviceSlug !== undefined && serviceId === null
          ? [{ path: 'body.serviceSlug', message: 'Unknown service', code: 'custom' }]
          : []),
        ...(body.outletSlug !== undefined && outletId === null
          ? [{ path: 'body.outletSlug', message: 'Unknown outlet', code: 'custom' }]
          : []),
      ]
      if (unknown.length > 0) throw new ValidationError(unknown)

      const created = await repository.create({
        ...base,
        status: 'NEW',
        ...(serviceId !== undefined && serviceId !== null && { serviceId }),
        ...(outletId !== undefined && outletId !== null && { outletId }),
        ...(body.pickupAddress !== undefined && { pickupAddress: body.pickupAddress }),
        ...(body.preferredPickupAt !== undefined && { preferredPickupAt: body.preferredPickupAt }),
      })

      if (mailer === null) {
        logger.info({ inquiryId: created.id }, 'Mail is not configured: notification skipped')
      } else {
        background.run(notify(created.id, created.createdAt, body))
      }
      return { id: created.id }
    },
  }
}

export type InquiriesService = ReturnType<typeof createInquiriesService>
