import { describe, expect, it } from 'vitest'
import { hashIp, sha256Hex } from './hash.js'

describe('hashing', () => {
  it('sha256Hex matches a known digest', () => {
    expect(sha256Hex('abc')).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    )
  })

  it('hashIp is a 64-char hex digest and deterministic per IP', () => {
    const hash = hashIp('203.0.113.7')

    expect(hash).toMatch(/^[0-9a-f]{64}$/)
    expect(hashIp('203.0.113.7')).toBe(hash)
    expect(hashIp('203.0.113.8')).not.toBe(hash)
  })

  it('is salted: it differs from the plain sha256 of the IP', () => {
    expect(hashIp('203.0.113.7')).not.toBe(sha256Hex('203.0.113.7'))
  })
})
