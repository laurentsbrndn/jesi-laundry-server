import type { Request, Response } from 'express'
import { getAuth, type AuthContext } from '../../core/auth/auth-context.js'
import { describeClientIpSources, getClientIp } from '../../core/http/client-ip.js'
import { parseCookies } from '../../core/http/cookies.js'
import { noContent, ok } from '../../core/http/response.js'
import { validate } from '../../core/middleware/validate.js'
import { hashIp } from '../../core/security/hash.js'
import { clearSessionCookie, setSessionCookie, type SessionCookieSettings } from './auth.cookie.js'
import { toAuthUserDto } from './auth.mapper.js'
import { changePasswordBody, loginBody } from './auth.schema.js'
import type { AuthService, RequestContext } from './auth.service.js'

export const validateLogin = validate({ body: loginBody })
export const validateChangePassword = validate({ body: changePasswordBody })

interface AuthControllerDeps {
  service: AuthService
  cookie: SessionCookieSettings
  clock?: () => Date
}

function requestContext(req: Request): RequestContext {
  return {
    ipHash: hashIp(getClientIp(req)),
    ipSources: describeClientIpSources(req),
    userAgent: req.get('user-agent'),
  }
}

export function createAuthController({
  service,
  cookie,
  clock = () => new Date(),
}: AuthControllerDeps) {
  const readToken = (req: Request): string | undefined =>
    parseCookies(req.get('cookie')).get(cookie.name)

  return {
    /** Used by requireAuth: validates the cookie, renews the session near expiry, clears a bad cookie. */
    async authenticate(req: Request, res: Response): Promise<AuthContext | null> {
      const token = readToken(req)
      if (token === undefined) return null
      const result = await service.authenticate(token)
      if (result === null) {
        clearSessionCookie(res, cookie)
        return null
      }
      if (result.renewedUntil !== undefined) {
        setSessionCookie(res, cookie, token, result.renewedUntil, clock())
      }
      return result.auth
    },

    login: async (req: Request, res: Response): Promise<void> => {
      const { body } = validateLogin.get(res)
      const { user, token, expiresAt } = await service.login(body, requestContext(req))
      setSessionCookie(res, cookie, token, expiresAt, clock())
      ok(res, { user: toAuthUserDto(user) })
    },

    logout: async (req: Request, res: Response): Promise<void> => {
      await service.logout(readToken(req), requestContext(req))
      clearSessionCookie(res, cookie)
      noContent(res)
    },

    me: (_req: Request, res: Response): void => {
      const auth = getAuth(res)
      ok(res, {
        user: toAuthUserDto(auth.user),
        session: { expiresAt: new Date(auth.expiresAt).toISOString() },
      })
    },

    changePassword: async (req: Request, res: Response): Promise<void> => {
      const { body } = validateChangePassword.get(res)
      const auth = getAuth(res)
      await service.changePassword(
        {
          userId: auth.user.id,
          sessionId: auth.sessionId,
          currentPassword: body.currentPassword,
          newPassword: body.newPassword,
        },
        requestContext(req),
      )
      noContent(res)
    },
  }
}

export type AuthController = ReturnType<typeof createAuthController>
