import { z } from 'zod'

export const MIN_PASSWORD_LENGTH = 12
export const MAX_PASSWORD_LENGTH = 128

/** New passwords: length only (no composition rules). The upper bound keeps argon2 work bounded. */
export const newPasswordSchema = z
  .string()
  .min(MIN_PASSWORD_LENGTH, `Must be at least ${MIN_PASSWORD_LENGTH} characters`)
  .max(MAX_PASSWORD_LENGTH, `Must be at most ${MAX_PASSWORD_LENGTH} characters`)

export const loginBody = z.object({
  email: z
    .email()
    .max(254)
    .transform((value) => value.toLowerCase()),
  // Login only compares; the cap stops an oversized value from costing argon2 time.
  password: z.string().min(1).max(256),
})

export const changePasswordBody = z
  .object({
    currentPassword: z.string().min(1).max(256),
    newPassword: newPasswordSchema,
  })
  .refine((body) => body.currentPassword !== body.newPassword, {
    path: ['newPassword'],
    error: 'Must differ from the current password',
  })

export type LoginBody = z.output<typeof loginBody>
export type ChangePasswordBody = z.output<typeof changePasswordBody>
