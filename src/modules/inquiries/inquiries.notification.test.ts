import { describe, expect, it } from 'vitest'
import { buildInquiryNotification } from './inquiries.notification.js'
import type { CreateInquiryBody } from './inquiries.schema.js'

const body: CreateInquiryBody = {
  type: 'PICKUP_REQUEST',
  name: 'Sari Dewi',
  phone: '+6281234567890',
  email: 'sari@example.com',
  message: 'Tolong jemput besok.\nTerima kasih.',
  serviceSlug: 'cuci-setrika',
  outletSlug: 'jesi-laundry-pusat',
  pickupAddress: 'Jl. Mawar 5',
  preferredPickupAt: new Date('2026-10-25T02:00:00.000Z'),
}

const input = { id: 'inq-1', createdAt: new Date('2026-10-21T03:00:00.000Z'), body }

describe('buildInquiryNotification', () => {
  const message = buildInquiryNotification(input, ['owner@example.id'])

  it('addresses the owner with a typed subject, reply-to, and an idempotency key', () => {
    expect(message.to).toEqual(['owner@example.id'])
    expect(message.subject).toBe('[Jesi Laundry] Permintaan jemput: Sari Dewi')
    expect(message.replyTo).toBe('sari@example.com')
    expect(message.idempotencyKey).toBe('inquiry/inq-1')
  })

  it('lists the contact details, WhatsApp link, pickup details in WIB, message, and id', () => {
    expect(message.text).toContain('Nama: Sari Dewi')
    expect(message.text).toContain('Telepon: +6281234567890')
    expect(message.text).toContain('WhatsApp: https://wa.me/6281234567890')
    expect(message.text).toContain('Email: sari@example.com')
    expect(message.text).toContain('Layanan: cuci-setrika')
    expect(message.text).toContain('Outlet: jesi-laundry-pusat')
    expect(message.text).toContain('Alamat jemput: Jl. Mawar 5')
    expect(message.text).toMatch(/Waktu jemput \(WIB\): .*09\.00/)
    expect(message.text).toContain('Tolong jemput besok.\nTerima kasih.')
    expect(message.text).toContain('ID: inq-1')
  })

  it('omits optional lines and the reply-to when they were not given', () => {
    const minimal = buildInquiryNotification(
      {
        ...input,
        body: { type: 'GENERAL', name: 'Budi', phone: '+6281234567890', message: 'Halo, tanya.' },
      },
      ['owner@example.id'],
    )

    expect(minimal.subject).toBe('[Jesi Laundry] Pertanyaan umum: Budi')
    expect(minimal.replyTo).toBeUndefined()
    for (const label of ['Email:', 'Layanan:', 'Outlet:', 'Alamat jemput:', 'Waktu jemput']) {
      expect(minimal.text).not.toContain(label)
    }
  })

  it('keeps the subject on one line and bounded, even for hostile names', () => {
    const hostile = buildInquiryNotification(
      { ...input, body: { ...body, name: 'Evil\r\nBcc: attacker@example.com' + 'x'.repeat(300) } },
      ['owner@example.id'],
    )

    expect(hostile.subject).not.toMatch(/[\r\n]/)
    expect(hostile.subject.length).toBeLessThanOrEqual(150)
  })

  it('never contains HTML markup of its own or an IP address field', () => {
    expect(message.text).not.toMatch(/<html|<body|<br/i)
    expect(message.text.toLowerCase()).not.toContain('ip')
  })
})
