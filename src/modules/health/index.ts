import { prisma } from '../../core/db/prisma.js'
import { logger } from '../../core/logger.js'
import { createHealthController } from './health.controller.js'
import { createHealthRepository } from './health.repository.js'
import { createHealthPublicRouter } from './health.public.routes.js'
import { createHealthService } from './health.service.js'

const repository = createHealthRepository(prisma)
const service = createHealthService({ ping: () => repository.ping(), logger })

export const healthPublicRouter = createHealthPublicRouter(createHealthController(service))
