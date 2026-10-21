import { describe, expect, it, vi } from 'vitest'
import { createResendMailer } from './resend-mailer.js'

type SendMock = ReturnType<typeof vi.fn>

function build(send: SendMock) {
  return createResendMailer({
    apiKey: 're_test',
    from: 'Jesi Laundry <noreply@example.id>',
    client: { emails: { send } } as never,
  })
}

const message = { to: ['owner@example.id'], subject: 'Halo', text: 'Isi pesan' }

describe('resend mailer', () => {
  it('maps the message to a Resend payload with the configured sender', async () => {
    const send = vi.fn().mockResolvedValue({ data: { id: 'msg_1' }, error: null })

    await build(send).send({ ...message, replyTo: 'cust@example.com', idempotencyKey: 'inquiry/1' })

    expect(send).toHaveBeenCalledWith(
      {
        from: 'Jesi Laundry <noreply@example.id>',
        to: ['owner@example.id'],
        subject: 'Halo',
        text: 'Isi pesan',
        replyTo: 'cust@example.com',
      },
      { idempotencyKey: 'inquiry/1' },
    )
  })

  it('omits optional fields that were not given', async () => {
    const send = vi.fn().mockResolvedValue({ data: { id: 'msg_1' }, error: null })

    await build(send).send(message)

    expect(send).toHaveBeenCalledWith(
      { from: 'Jesi Laundry <noreply@example.id>', ...message },
      undefined,
    )
  })

  it('throws when the SDK returns an error instead of throwing', async () => {
    const send = vi
      .fn()
      .mockResolvedValue({ data: null, error: { name: 'validation_error', message: 'bad from' } })

    await expect(build(send).send(message)).rejects.toThrowError(
      'Resend rejected the email: validation_error: bad from',
    )
  })

  it('propagates network-level failures', async () => {
    const send = vi.fn().mockRejectedValue(new Error('socket hang up'))

    await expect(build(send).send(message)).rejects.toThrowError('socket hang up')
  })
})
