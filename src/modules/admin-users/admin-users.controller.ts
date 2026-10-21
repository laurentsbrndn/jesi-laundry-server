import type { Request, Response } from 'express'
import { getAuth } from '../../core/auth/auth-context.js'
import { getClientIp } from '../../core/http/client-ip.js'
import { created, noContent, ok, paginated } from '../../core/http/response.js'
import { validate } from '../../core/middleware/validate.js'
import { hashIp } from '../../core/security/hash.js'
import {
  adminUserParams,
  createAdminUserBody,
  listAdminUsersQuery,
  resetPasswordBody,
  updateAdminUserBody,
} from './admin-users.schema.js'
import type { Actor, AdminUsersService } from './admin-users.service.js'

export const validateList = validate({ query: listAdminUsersQuery })
export const validateIdParam = validate({ params: adminUserParams })
export const validateCreate = validate({ body: createAdminUserBody })
export const validateUpdate = validate({ params: adminUserParams, body: updateAdminUserBody })
export const validateResetPassword = validate({ params: adminUserParams, body: resetPasswordBody })

function actorOf(req: Request, res: Response): Actor {
  return { id: getAuth(res).user.id, ipHash: hashIp(getClientIp(req)) }
}

export function createAdminUsersController(service: AdminUsersService) {
  return {
    list: async (_req: Request, res: Response): Promise<void> => {
      const { query } = validateList.get(res)
      const { items, total } = await service.list(query)
      paginated(res, items, { page: query.page, pageSize: query.pageSize, total })
    },
    get: async (_req: Request, res: Response): Promise<void> => {
      ok(res, await service.get(validateIdParam.get(res).params.id))
    },
    create: async (req: Request, res: Response): Promise<void> => {
      created(res, await service.create(actorOf(req, res), validateCreate.get(res).body))
    },
    update: async (req: Request, res: Response): Promise<void> => {
      const { params, body } = validateUpdate.get(res)
      ok(res, await service.update(actorOf(req, res), params.id, body))
    },
    remove: async (req: Request, res: Response): Promise<void> => {
      await service.remove(actorOf(req, res), validateIdParam.get(res).params.id)
      noContent(res)
    },
    resetPassword: async (req: Request, res: Response): Promise<void> => {
      const { params, body } = validateResetPassword.get(res)
      await service.resetPassword(actorOf(req, res), params.id, body.password)
      noContent(res)
    },
  }
}

export type AdminUsersController = ReturnType<typeof createAdminUsersController>
