import { z } from 'zod'
import {
  MAX_PASSWORD_LENGTH,
  MIN_PASSWORD_LENGTH,
  newPasswordSchema,
} from '../../core/security/password-policy.js'

export { MAX_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH, newPasswordSchema }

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
