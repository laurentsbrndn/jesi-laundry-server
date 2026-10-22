import { z } from 'zod'
import type { ZodOpenApiPathsObject } from 'zod-openapi'
import { dataOf, describesDto, errorResponses, jsonResponse } from '../../openapi/common.js'
import type { AuthUserDto } from './auth.mapper.js'
import { changePasswordBody, loginBody } from './auth.schema.js'

export const authUserSchema = describesDto<AuthUserDto>()(
  z
    .strictObject({
      id: z.uuid(),
      email: z.email(),
      name: z.string(),
      role: z.enum(['OWNER', 'EDITOR']),
    })
    .meta({ id: 'AuthUser' }),
)

export const loginResponseSchema = dataOf(z.strictObject({ user: authUserSchema }))

export const meResponseSchema = dataOf(
  z.strictObject({
    user: authUserSchema,
    session: z.strictObject({ expiresAt: z.iso.datetime() }),
  }),
)

const ORIGIN_NOTE =
  'Every state-changing admin request must carry an `Origin` header that is listed in `CORS_ORIGINS`; ' +
  'otherwise the answer is 403.'

export const authPaths: ZodOpenApiPathsObject = {
  '/admin/auth/login': {
    post: {
      operationId: 'login',
      tags: ['Auth'],
      summary: 'Sign in',
      description:
        `${ORIGIN_NOTE} Wrong email, wrong password, and a disabled account all answer the same 401. ` +
        'Limited to 5 attempts per 15 minutes per visitor; when the limiter store is down the login is ' +
        'refused (it fails closed).',
      requestBody: { content: { 'application/json': { schema: loginBody } } },
      responses: {
        '200': {
          ...jsonResponse('Signed in', loginResponseSchema),
          headers: {
            'Set-Cookie': {
              description:
                'The session cookie: HttpOnly, Path=/api/v1/admin, Secure in production, SameSite from ' +
                'COOKIE_SAMESITE. Its name defaults to `jl_session`.',
              schema: { type: 'string' },
            },
          },
        },
        ...errorResponses(400, 401, 403, 413, 429),
      },
    },
  },
  '/admin/auth/logout': {
    post: {
      operationId: 'logout',
      tags: ['Auth'],
      summary: 'Sign out',
      description: `${ORIGIN_NOTE} Tolerant: it clears the cookie even when the session is already gone.`,
      responses: {
        '204': { description: 'Signed out; the session cookie is cleared' },
        ...errorResponses(403),
      },
    },
  },
  '/admin/auth/me': {
    get: {
      operationId: 'getCurrentAdmin',
      tags: ['Auth'],
      summary: 'The signed-in admin and when the session ends',
      security: [{ sessionCookie: [] }],
      responses: {
        '200': jsonResponse('The current admin', meResponseSchema),
        ...errorResponses(401),
      },
    },
  },
  '/admin/auth/password': {
    patch: {
      operationId: 'changePassword',
      tags: ['Auth'],
      summary: 'Change the own password',
      description:
        `${ORIGIN_NOTE} Ends every other session of the admin. Limited to 5 attempts per 15 minutes ` +
        'per admin.',
      security: [{ sessionCookie: [] }],
      requestBody: { content: { 'application/json': { schema: changePasswordBody } } },
      responses: {
        '204': { description: 'Password changed' },
        ...errorResponses(400, 401, 403, 413, 429),
      },
    },
  },
}
