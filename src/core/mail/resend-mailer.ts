import { Resend } from 'resend'
import type { Mailer } from './mailer.js'

interface ResendMailerOptions {
  apiKey: string
  from: string
  client?: Pick<Resend, 'emails'>
}

/** Sends through Resend. The SDK returns `{ error }` instead of throwing, so it is rethrown here. */
export function createResendMailer({ apiKey, from, client }: ResendMailerOptions): Mailer {
  const resend = client ?? new Resend(apiKey)
  return {
    async send(message) {
      const { error } = await resend.emails.send(
        {
          from,
          to: message.to,
          subject: message.subject,
          text: message.text,
          ...(message.replyTo !== undefined && { replyTo: message.replyTo }),
        },
        message.idempotencyKey === undefined
          ? undefined
          : { idempotencyKey: message.idempotencyKey },
      )
      if (error !== null) {
        throw new Error(`Resend rejected the email: ${error.name}: ${error.message}`)
      }
    },
  }
}
