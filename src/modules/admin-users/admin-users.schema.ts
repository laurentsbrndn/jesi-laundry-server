import { z } from 'zod'
import { newPasswordSchema } from '../../core/security/password-policy.js'
import { paginationQuery } from '../../core/utils/pagination.js'
import { booleanFlag } from '../../core/utils/query.js'
import { singleLine } from '../../core/utils/text.js'

const role = z.enum(['OWNER', 'EDITOR'])
const email = z
  .email()
  .max(254)
  .transform((value) => value.toLowerCase())

export const adminUserParams = z.object({ id: z.uuid() })

export const listAdminUsersQuery = paginationQuery.extend({
  q: z.string().trim().min(1).max(100).optional(),
  role: role.optional(),
  isActive: booleanFlag.optional(),
})

export const createAdminUserBody = z.object({
  email,
  name: singleLine(2, 100),
  password: newPasswordSchema,
  role,
})

export const updateAdminUserBody = z
  .object({
    email: email.optional(),
    name: singleLine(2, 100).optional(),
    role: role.optional(),
    isActive: z.boolean().optional(),
  })
  .refine((body) => Object.values(body).some((value) => value !== undefined), {
    error: 'Provide at least one field to change',
  })

export const resetPasswordBody = z.object({ password: newPasswordSchema })

export type CreateAdminUserBody = z.output<typeof createAdminUserBody>
export type UpdateAdminUserBody = z.output<typeof updateAdminUserBody>
