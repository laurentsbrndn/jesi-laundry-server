import { prisma } from '../../core/db/prisma.js'
import { runInTransaction } from '../../core/db/transaction.js'
import { hashPassword } from '../../core/security/password.js'
import { auditService } from '../audit/index.js'
import { sessionRevoker } from '../auth/index.js'
import { createAdminUsersAdminRouter } from './admin-users.admin.routes.js'
import { createAdminUsersController } from './admin-users.controller.js'
import { createAdminUsersRepository } from './admin-users.repository.js'
import { createAdminUsersService } from './admin-users.service.js'

const service = createAdminUsersService({
  repository: createAdminUsersRepository(prisma),
  audit: auditService,
  transaction: runInTransaction,
  sessions: sessionRevoker,
  hashPassword,
})

export const adminUsersAdminRouter = createAdminUsersAdminRouter(
  createAdminUsersController(service),
)

/** Account recovery used by the `admin:reset-password` command. */
export const recoverAdminAccount = (input: Parameters<typeof service.recoverAccount>[0]) =>
  service.recoverAccount(input)
