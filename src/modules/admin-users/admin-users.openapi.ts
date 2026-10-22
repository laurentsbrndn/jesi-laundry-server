import { z } from 'zod'
import type { ZodOpenApiPathsObject } from 'zod-openapi'
import {
  NO_CONTENT,
  SESSION_SECURITY,
  adminDescription,
  adminErrors,
  dataOf,
  describesDto,
  jsonResponse,
  pagedOf,
} from '../../openapi/common.js'
import type { AdminUserDto } from './admin-users.mapper.js'
import {
  adminUserParams,
  createAdminUserBody,
  listAdminUsersQuery,
  resetPasswordBody,
  updateAdminUserBody,
} from './admin-users.schema.js'

export const adminUserSchema = describesDto<AdminUserDto>()(
  z
    .strictObject({
      id: z.uuid(),
      email: z.email(),
      name: z.string(),
      role: z.enum(['OWNER', 'EDITOR']),
      isActive: z.boolean(),
      lastLoginAt: z.iso.datetime().nullable(),
      createdAt: z.iso.datetime(),
    })
    .meta({ id: 'AdminUser' }),
)

const OWNER = ['OWNER'] as const

export const adminUsersPaths: ZodOpenApiPathsObject = {
  '/admin/admin-users': {
    get: {
      operationId: 'listAdminUsers',
      tags: ['Admin users'],
      summary: 'List admin accounts',
      description: adminDescription(OWNER, { write: false }),
      security: SESSION_SECURITY,
      requestParams: { query: listAdminUsersQuery },
      responses: {
        '200': jsonResponse('A page of accounts', pagedOf(adminUserSchema)),
        ...adminErrors(400),
      },
    },
    post: {
      operationId: 'createAdminUser',
      tags: ['Admin users'],
      summary: 'Create an admin account',
      description: adminDescription(OWNER, {
        write: true,
        extra:
          'The email is stored in lower case and must be unused (409). The password needs 12 to 128 characters.',
      }),
      security: SESSION_SECURITY,
      requestBody: { content: { 'application/json': { schema: createAdminUserBody } } },
      responses: {
        '201': jsonResponse('The new account', dataOf(adminUserSchema)),
        ...adminErrors(400, 409, 413),
      },
    },
  },
  '/admin/admin-users/{id}': {
    get: {
      operationId: 'getAdminUser',
      tags: ['Admin users'],
      summary: 'One admin account',
      description: adminDescription(OWNER, { write: false }),
      security: SESSION_SECURITY,
      requestParams: { path: adminUserParams },
      responses: {
        '200': jsonResponse('The account', dataOf(adminUserSchema)),
        ...adminErrors(400, 404),
      },
    },
    patch: {
      operationId: 'updateAdminUser',
      tags: ['Admin users'],
      summary: 'Change name, email, role, or active state',
      description: adminDescription(OWNER, {
        write: true,
        extra:
          'Deactivating an account ends all its sessions. The last active OWNER cannot be demoted or ' +
          'deactivated, and you cannot change your own role or deactivate yourself (409).',
      }),
      security: SESSION_SECURITY,
      requestParams: { path: adminUserParams },
      requestBody: { content: { 'application/json': { schema: updateAdminUserBody } } },
      responses: {
        '200': jsonResponse('The updated account', dataOf(adminUserSchema)),
        ...adminErrors(400, 404, 409, 413),
      },
    },
    delete: {
      operationId: 'deleteAdminUser',
      tags: ['Admin users'],
      summary: 'Delete an admin account',
      description: adminDescription(OWNER, {
        write: true,
        extra: 'You cannot delete yourself or the last OWNER (409).',
      }),
      security: SESSION_SECURITY,
      requestParams: { path: adminUserParams },
      responses: { '204': NO_CONTENT, ...adminErrors(400, 404, 409) },
    },
  },
  '/admin/admin-users/{id}/reset-password': {
    post: {
      operationId: 'resetAdminUserPassword',
      tags: ['Admin users'],
      summary: "Set another admin's password",
      description: adminDescription(OWNER, {
        write: true,
        extra:
          "Ends all of that account's sessions. For your own account use PATCH /admin/auth/password (409).",
      }),
      security: SESSION_SECURITY,
      requestParams: { path: adminUserParams },
      requestBody: { content: { 'application/json': { schema: resetPasswordBody } } },
      responses: { '204': NO_CONTENT, ...adminErrors(400, 404, 409, 413) },
    },
  },
}
