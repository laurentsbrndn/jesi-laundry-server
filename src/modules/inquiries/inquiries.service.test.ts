import { pino } from 'pino'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { TurnstileVerifier } from '../../core/bot/turnstile.js'
import { BotCheckFailedError, ValidationError } from '../../core/errors/app-error.js'
import type { BackgroundRunner } from '../../core/http/background.js'
import type { Mailer } from '../../core/mail/mailer.js'
import type { NewInquiry } from './inquiries.repository.js'
import type { CreateInquiryBody } from './inquiries.schema.js'
import { createInquiriesService, type InquiryContext } from './inquiries.service.js'

const logger = pino({ level: 'silent' })
const NOW = new Date('2026-10-21T03:00:00.000Z')
const CONTEXT: InquiryContext = {
  ip: '203.0.113.7',
  ipHash: 'h'.repeat(64),
  userAgent: 'Mozilla/5.0',
}
const BODY: CreateInquiryBody = {
  type: 'GENERAL',
  name: 'Sari Dewi',
  phone: '+6281234567890',
  message: 'Berapa harga cuci selimut?',
  turnstileToken: 'tok',
}

function setup(
  options: {
    turnstile?: boolean
    mailer?: Mailer | null
    markNotified?: () => Promise<void>
    serviceId?: string | null
    outletId?: string | null
  } = {},
) {
  const created: NewInquiry[] = []
  const create = vi.fn((data: NewInquiry) => {
    created.push(data)
    return Promise.resolve({ id: `inq-${created.length}`, createdAt: NOW })
  })
  const markNotified = vi.fn(options.markNotified ?? (() => Promise.resolve()))
  const verify = vi.fn().mockResolvedValue(options.turnstile ?? true)
  const turnstile: TurnstileVerifier = { verify }
  const send = vi.fn().mockResolvedValue(undefined)
  const mailer: Mailer | null = options.mailer === undefined ? { send } : options.mailer
  const tasks: Promise<unknown>[] = []
  const background: BackgroundRunner = { run: (task) => tasks.push(task) }
  const serviceIdBySlug = vi
    .fn()
    .mockResolvedValue(options.serviceId === undefined ? 'service-1' : options.serviceId)
  const outletIdBySlug = vi
    .fn()
    .mockResolvedValue(options.outletId === undefined ? 'outlet-1' : options.outletId)
  const service = createInquiriesService({
    repository: { create, markNotified },
    turnstile,
    mailer,
    notifyTo: ['owner@example.id'],
    background,
    lookups: { serviceIdBySlug, outletIdBySlug },
    clock: () => NOW,
    logger,
  })
  return {
    service,
    created,
    create,
    markNotified,
    verify,
    send,
    tasks,
    serviceIdBySlug,
    outletIdBySlug,
  }
}

describe('inquiries service', () => {
  describe('a normal submission', () => {
    it('stores a NEW inquiry with the hashed IP and truncated user agent, and returns only the id', async () => {
      const { service, created } = setup()

      const result = await service.create(
        { ...BODY, email: 'sari@example.com' },
        { ...CONTEXT, userAgent: 'u'.repeat(600) },
      )

      expect(result).toEqual({ id: 'inq-1' })
      expect(created[0]).toEqual({
        type: 'GENERAL',
        name: 'Sari Dewi',
        phone: '+6281234567890',
        email: 'sari@example.com',
        message: 'Berapa harga cuci selimut?',
        status: 'NEW',
        ipHash: CONTEXT.ipHash,
        userAgent: 'u'.repeat(512),
      })
      expect(JSON.stringify(created)).not.toContain(CONTEXT.ip)
    })

    it('verifies the Turnstile token with the visitor IP', async () => {
      const { service, verify } = setup()

      await service.create(BODY, CONTEXT)

      expect(verify).toHaveBeenCalledWith({ token: 'tok', ip: CONTEXT.ip })
    })

    it('resolves service and outlet slugs to ids and stores the pickup details', async () => {
      const { service, created } = setup()
      const preferredPickupAt = new Date('2026-10-25T02:00:00.000Z')

      await service.create(
        {
          ...BODY,
          type: 'PICKUP_REQUEST',
          serviceSlug: 'cuci-setrika',
          outletSlug: 'pusat',
          pickupAddress: 'Jl. Mawar 5',
          preferredPickupAt,
        },
        CONTEXT,
      )

      expect(created[0]).toMatchObject({
        type: 'PICKUP_REQUEST',
        serviceId: 'service-1',
        outletId: 'outlet-1',
        pickupAddress: 'Jl. Mawar 5',
        preferredPickupAt,
      })
    })

    it('omits an empty user agent', async () => {
      const { service, created } = setup()

      await service.create(BODY, { ...CONTEXT, userAgent: '' })

      expect(created[0]).not.toHaveProperty('userAgent')
    })

    it.each([
      ['service', { serviceSlug: 'nope' }, { serviceId: null }, ['body.serviceSlug']],
      ['outlet', { outletSlug: 'nope' }, { outletId: null }, ['body.outletSlug']],
      [
        'service and outlet',
        { serviceSlug: 'a', outletSlug: 'b' },
        { serviceId: null, outletId: null },
        ['body.serviceSlug', 'body.outletSlug'],
      ],
    ])(
      'rejects an unknown %s slug with a validation error',
      async (_case, extra, setupOptions, paths) => {
        const { service, create, send } = setup(setupOptions)

        const error = await service
          .create({ ...BODY, ...extra }, CONTEXT)
          .catch((caught: unknown) => caught)

        expect(error).toBeInstanceOf(ValidationError)
        expect((error as ValidationError).details).toEqual(
          paths.map((path) => ({
            path,
            message: expect.stringContaining('Unknown') as unknown,
            code: 'custom',
          })),
        )
        expect(create).not.toHaveBeenCalled()
        expect(send).not.toHaveBeenCalled()
      },
    )

    it('does not look up slugs that were not sent', async () => {
      const { service, serviceIdBySlug, outletIdBySlug } = setup()

      await service.create(BODY, CONTEXT)

      expect(serviceIdBySlug).not.toHaveBeenCalled()
      expect(outletIdBySlug).not.toHaveBeenCalled()
    })
  })

  describe('spam paths', () => {
    it('stores a honeypot hit as SPAM, answers like a success, and does nothing else', async () => {
      const { service, created, verify, send, tasks, serviceIdBySlug } = setup()

      const result = await service.create(
        { ...BODY, website: 'http://spam.example', serviceSlug: 'cuci-setrika' },
        CONTEXT,
      )

      expect(result).toEqual({ id: 'inq-1' })
      expect(created).toHaveLength(1)
      expect(created[0]).toMatchObject({ status: 'SPAM', ipHash: CONTEXT.ipHash })
      expect(created[0]).not.toHaveProperty('serviceId')
      expect(verify).not.toHaveBeenCalled()
      expect(serviceIdBySlug).not.toHaveBeenCalled()
      expect(tasks).toHaveLength(0)
      expect(send).not.toHaveBeenCalled()
    })

    it('treats a whitespace-only honeypot as empty', async () => {
      const { service, created } = setup()

      await service.create({ ...BODY, website: '   ' }, CONTEXT)

      expect(created[0]).toMatchObject({ status: 'NEW' })
    })

    it('rejects with BOT_CHECK_FAILED and stores nothing when Turnstile fails', async () => {
      const { service, create, send, tasks } = setup({ turnstile: false })

      const error = await service.create(BODY, CONTEXT).catch((caught: unknown) => caught)

      expect(error).toBeInstanceOf(BotCheckFailedError)
      expect((error as BotCheckFailedError).code).toBe('BOT_CHECK_FAILED')
      expect(create).not.toHaveBeenCalled()
      expect(tasks).toHaveLength(0)
      expect(send).not.toHaveBeenCalled()
    })

    it('sends an empty token to the verifier when the client sent none', async () => {
      const { service, verify } = setup({ turnstile: false })

      await service.create({ ...BODY, turnstileToken: undefined }, CONTEXT).catch(() => undefined)

      expect(verify).toHaveBeenCalledWith({ token: '', ip: CONTEXT.ip })
    })
  })

  describe('email notification', () => {
    let context: ReturnType<typeof setup>

    beforeEach(() => {
      context = setup()
    })

    it('answers before the email is sent and hands the notification to the background runner', async () => {
      const { service, send, tasks } = context

      await service.create(BODY, CONTEXT)

      expect(tasks).toHaveLength(1)
      await Promise.all(tasks)
      expect(send).toHaveBeenCalledOnce()
      expect(send.mock.calls[0]?.[0]).toMatchObject({
        to: ['owner@example.id'],
        idempotencyKey: 'inquiry/inq-1',
      })
    })

    it('records notifiedAt after a successful send', async () => {
      const { service, tasks, markNotified } = context

      await service.create(BODY, CONTEXT)
      await Promise.all(tasks)

      expect(markNotified).toHaveBeenCalledWith('inq-1', NOW)
    })

    it('does not fail the request when the email fails, and leaves notifiedAt empty', async () => {
      const failing = setup()
      failing.send.mockRejectedValue(new Error('Resend is down'))

      const result = await failing.service.create(BODY, CONTEXT)

      expect(result).toEqual({ id: 'inq-1' })
      await expect(Promise.all(failing.tasks)).resolves.toBeDefined()
      expect(failing.markNotified).not.toHaveBeenCalled()
    })

    it('swallows a failure to record notifiedAt', async () => {
      const flaky = setup({ markNotified: () => Promise.reject(new Error('db blip')) })

      await flaky.service.create(BODY, CONTEXT)

      await expect(Promise.all(flaky.tasks)).resolves.toBeDefined()
    })

    it('skips the notification when mail is not configured', async () => {
      const unconfigured = setup({ mailer: null })

      const result = await unconfigured.service.create(BODY, CONTEXT)

      expect(result).toEqual({ id: 'inq-1' })
      expect(unconfigured.tasks).toHaveLength(0)
      expect(unconfigured.markNotified).not.toHaveBeenCalled()
    })
  })

  it('propagates a database failure so the client gets an error instead of a false success', async () => {
    const { service, create } = setup()
    create.mockRejectedValueOnce(new Error('connection lost'))

    await expect(service.create(BODY, CONTEXT)).rejects.toThrowError('connection lost')
  })
})
