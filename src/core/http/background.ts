import { waitUntil } from '@vercel/functions'

/** Runs work after the response has been sent. */
export interface BackgroundRunner {
  run(task: Promise<unknown>): void
}

/** On Vercel, waitUntil keeps the function alive until the task settles. */
export function createVercelBackgroundRunner(): BackgroundRunner {
  return { run: (task) => waitUntil(task) }
}
