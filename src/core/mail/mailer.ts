export interface MailMessage {
  to: string[]
  subject: string
  text: string
  replyTo?: string
  /** Prevents duplicate sends when a message is retried (Resend keeps keys for 24 h). */
  idempotencyKey?: string
}

export interface Mailer {
  /** Throws when the message could not be sent. */
  send(message: MailMessage): Promise<void>
}
