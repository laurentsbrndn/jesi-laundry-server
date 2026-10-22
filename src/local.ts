import { env } from './config/env.js'
import { createApp } from './core/http/create-app.js'
import { LOCAL_HOST, listenLocal } from './core/http/listen-local.js'
import { logger } from './core/logger.js'

// Local listener for `npm run dev:node`. Vercel uses src/index.ts instead.
listenLocal(createApp(), env.PORT, (error?: Error) => {
  if (error !== undefined) {
    logger.fatal({ err: error }, 'Failed to start server')
    process.exitCode = 1
    return
  }
  logger.info(`Listening on http://${LOCAL_HOST}:${env.PORT}`)
})
