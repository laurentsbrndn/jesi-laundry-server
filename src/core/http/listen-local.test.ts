import type { AddressInfo } from 'node:net'
import express from 'express'
import { afterEach, describe, expect, it } from 'vitest'
import { LOCAL_HOST, listenLocal } from './listen-local.js'

describe('listenLocal', () => {
  const servers: ReturnType<typeof listenLocal>[] = []
  afterEach(() => {
    for (const server of servers.splice(0)) server.close()
  })

  it('listens on the loopback interface only, not on all interfaces', async () => {
    const server = await new Promise<ReturnType<typeof listenLocal>>((resolve) => {
      const listening = listenLocal(express(), 0, () => {
        resolve(listening)
      })
      servers.push(listening)
    })

    const address = server.address() as AddressInfo
    expect(LOCAL_HOST).toBe('127.0.0.1')
    expect(address.address).toBe('127.0.0.1')
    expect(address.address).not.toBe('::')
    expect(address.address).not.toBe('0.0.0.0')
  })

  it('serves requests on the loopback address', async () => {
    const app = express()
    app.get('/ping', (_req, res) => {
      res.json({ data: 'pong' })
    })
    const server = await new Promise<ReturnType<typeof listenLocal>>((resolve) => {
      const listening = listenLocal(app, 0, () => {
        resolve(listening)
      })
      servers.push(listening)
    })

    const response = await fetch(`http://127.0.0.1:${(server.address() as AddressInfo).port}/ping`)

    expect(await response.json()).toEqual({ data: 'pong' })
  })
})
