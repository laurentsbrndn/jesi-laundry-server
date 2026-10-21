import type { Request, Response } from 'express'
import { getClientIp } from '../http/client-ip.js'
import { hashIp } from '../security/hash.js'
import { getAuth } from './auth-context.js'

/** The signed-in admin making a change, plus the hashed IP for the audit row. */
export interface Actor {
  id: string
  ipHash: string
}

export function getActor(req: Request, res: Response): Actor {
  return { id: getAuth(res).user.id, ipHash: hashIp(getClientIp(req)) }
}
