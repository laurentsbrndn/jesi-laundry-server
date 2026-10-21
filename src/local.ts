import { env } from './config/env.js'
import { createApp } from './core/http/create-app.js'
import { logger } from './core/logger.js'

// Local listener for `npm run dev:node`. Vercel uses src/index.ts instead.
createApp().listen(env.PORT, (error?: Error) => {
  if (error !== undefined) {
    logger.fatal({ err: error }, 'Failed to start server')
    process.exitCode = 1
    return
  }
  logger.info(`Listening on http://localhost:${env.PORT}`)
})
