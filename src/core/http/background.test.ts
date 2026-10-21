import { describe, expect, it, vi } from 'vitest'

const waitUntil = vi.fn()
vi.mock('@vercel/functions', () => ({ waitUntil }))

const { createVercelBackgroundRunner } = await import('./background.js')

describe('vercel background runner', () => {
  it('hands the task to waitUntil', () => {
    const task = Promise.resolve()

    createVercelBackgroundRunner().run(task)

    expect(waitUntil).toHaveBeenCalledWith(task)
  })
})
