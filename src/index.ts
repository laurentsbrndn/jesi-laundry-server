import type { Express } from 'express'
import { createApp } from './core/http/create-app.js'

// Vercel entry point (zero-config Express): the default export is the app.
const app: Express = createApp()

export default app
