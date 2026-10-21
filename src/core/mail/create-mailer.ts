import { env } from '../../config/env.js'
import type { Mailer } from './mailer.js'
import { createResendMailer } from './resend-mailer.js'

/** The Resend mailer, or null when mail is not configured (allowed outside production). */
export function createMailer(): Mailer | null {
  if (env.RESEND_API_KEY === undefined || env.MAIL_FROM === undefined) return null
  return createResendMailer({ apiKey: env.RESEND_API_KEY, from: env.MAIL_FROM })
}
