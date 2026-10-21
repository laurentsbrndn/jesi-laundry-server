import type { Request, Response } from 'express'
import { getActor } from '../../core/auth/actor.js'
import { created, noContent, ok, paginated } from '../../core/http/response.js'
import { validate } from '../../core/middleware/validate.js'
import {
  createRegisterMediaBody,
  listMediaQuery,
  mediaParams,
  updateMediaBody,
} from './media.schema.js'
import type { MediaService } from './media.service.js'

export const validateList = validate({ query: listMediaQuery })
export const validateId = validate({ params: mediaParams })
export const validateUpdate = validate({ params: mediaParams, body: updateMediaBody })

export function createMediaController(service: MediaService, folder: string) {
  const validateRegister = validate({ body: createRegisterMediaBody(folder) })

  return {
    validateRegister,
    list: async (_req: Request, res: Response): Promise<void> => {
      const { query } = validateList.get(res)
      const { items, total } = await service.list(query)
      paginated(res, items, { page: query.page, pageSize: query.pageSize, total })
    },
    sign: (_req: Request, res: Response): void => {
      ok(res, service.sign())
    },
    register: async (req: Request, res: Response): Promise<void> => {
      created(res, await service.register(getActor(req, res), validateRegister.get(res).body))
    },
    updateAltText: async (req: Request, res: Response): Promise<void> => {
      const { params, body } = validateUpdate.get(res)
      ok(res, await service.updateAltText(getActor(req, res), params.id, body.altText))
    },
    remove: async (req: Request, res: Response): Promise<void> => {
      await service.remove(getActor(req, res), validateId.get(res).params.id)
      noContent(res)
    },
  }
}

export type MediaController = ReturnType<typeof createMediaController>
