import { createHealthController } from './health.controller.js'
import { createHealthPublicRouter } from './health.public.routes.js'
import { createHealthService } from './health.service.js'

// The database check is stubbed until the database layer exists (spec §12, phase 2).
const service = createHealthService({ checkDb: () => Promise.resolve('skipped') })

export const healthPublicRouter = createHealthPublicRouter(createHealthController(service))
