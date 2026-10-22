import type { Server } from 'node:http'
import type { Express } from 'express'

/** The local development server listens on the loopback interface only, never on the network. */
export const LOCAL_HOST = '127.0.0.1'

export function listenLocal(
  app: Express,
  port: number,
  onListening: (error?: Error) => void,
): Server {
  return app.listen(port, LOCAL_HOST, onListening)
}
