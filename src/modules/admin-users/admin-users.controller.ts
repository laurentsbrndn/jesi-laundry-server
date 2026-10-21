import type { Request, Response } from 'express'
import { getActor } from '../../core/auth/actor.js'
import { created, noContent, ok, paginated } from '../../core/http/response.js'
import { validate } from '../../core/middleware/validate.js'
import {
  adminUserParams,
  createAdminUserBody,
  listAdminUsersQuery,
  resetPasswordBody,
  updateAdminUserBody,
} from './admin-users.schema.js'
import type { AdminUsersService } from './admin-users.service.js'

export const validateList = validate({ query: listAdminUsersQuery })
export const validateIdParam = validate({ params: adminUserParams })
export const validateCreate = validate({ body: createAdminUserBody })
export const validateUpdate = validate({ params: adminUserParams, body: updateAdminUserBody })
export const validateResetPassword = validate({ params: adminUserParams, body: resetPasswordBody })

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
      created(res, await service.create(getActor(req, res), validateCreate.get(res).body))
    },
    update: async (req: Request, res: Response): Promise<void> => {
      const { params, body } = validateUpdate.get(res)
      ok(res, await service.update(getActor(req, res), params.id, body))
    },
    remove: async (req: Request, res: Response): Promise<void> => {
      await service.remove(getActor(req, res), validateIdParam.get(res).params.id)
      noContent(res)
    },
    resetPassword: async (req: Request, res: Response): Promise<void> => {
      const { params, body } = validateResetPassword.get(res)
      await service.resetPassword(getActor(req, res), params.id, body.password)
      noContent(res)
    },
  }
}

export type AdminUsersController = ReturnType<typeof createAdminUsersController>
