import { createHash } from 'node:crypto'
import { v2 as realCloudinary } from 'cloudinary'
import { describe, expect, it, vi } from 'vitest'
import { RateLimitedError } from '../errors/app-error.js'
import { createCloudinaryStorage, type CloudinarySdk } from './cloudinary-storage.js'

const CREDENTIALS = { cloudName: 'demo-cloud', apiKey: '123456789012345', apiSecret: 'abcd' }
const NOW = new Date('2026-10-21T03:00:00.000Z')
const TIMESTAMP = Math.floor(NOW.getTime() / 1000)

const resourceBody = {
  public_id: 'jesi-laundry/abc123',
  secure_url: 'https://res.cloudinary.com/demo-cloud/image/upload/v1/jesi-laundry/abc123.jpg',
  width: 1200,
  height: 800,
  format: 'jpg',
  bytes: 123456,
  resource_type: 'image',
  type: 'upload',
  asset_folder: 'jesi-laundry',
}

function fakeSdk(overrides: Partial<{ resource: unknown; destroy: unknown }> = {}) {
  const resource = vi.fn(() =>
    overrides.resource instanceof Error ||
    (overrides.resource !== undefined && 'rejects' in (overrides.resource as object))
      ? // The real SDK rejects with plain objects, not Error instances.
        // eslint-disable-next-line @typescript-eslint/prefer-promise-reject-errors
        Promise.reject((overrides.resource as { rejects: unknown }).rejects)
      : Promise.resolve(overrides.resource ?? resourceBody),
  )
  const destroy = vi.fn(() => Promise.resolve(overrides.destroy ?? { result: 'ok' }))
  const config = vi.fn()
  const signed = vi.fn((params: Record<string, unknown>, secret: string) => {
    // An independent implementation of Cloudinary's documented algorithm (SHA-1 variant).
    const text = Object.keys(params)
      .sort()
      .map((key) => `${key}=${String(params[key])}`)
      .join('&')
    return createHash('sha1').update(`${text}${secret}`).digest('hex')
  })
  const sdk: CloudinarySdk = {
    config,
    utils: { api_sign_request: signed },
    api: { resource },
    uploader: { destroy },
  }
  return { sdk, config, resource, destroy, signed }
}

function build(sdk: CloudinarySdk) {
  return createCloudinaryStorage({
    credentials: CREDENTIALS,
    folder: 'jesi-laundry',
    sdk,
    clock: () => NOW,
  })
}

describe('cloudinary storage', () => {
  it('signs like the real Cloudinary SDK (sorted name=value pairs joined by &, secret appended, SHA-1)', () => {
    const storage = createCloudinaryStorage({
      credentials: CREDENTIALS,
      folder: 'jesi-laundry',
      sdk: {
        config: () => undefined,
        utils: {
          api_sign_request: (params, secret) =>
            realCloudinary.utils.api_sign_request(params, secret),
        },
        api: { resource: () => Promise.reject(new Error('not used')) },
        uploader: { destroy: () => Promise.reject(new Error('not used')) },
      },
      clock: () => NOW,
    })

    const expected = createHash('sha1')
      .update(`folder=jesi-laundry&timestamp=${TIMESTAMP}abcd`)
      .digest('hex')
    expect(storage.signUpload().signature).toBe(expected)
  })

  it('reproduces the example from the Cloudinary documentation', () => {
    expect(realCloudinary.utils.api_sign_request({ timestamp: 1315060510 }, 'abcd')).toBe(
      'a21ad0f63beb4de2e5575204b79ab90bffb02c10',
    )
  })

  it('configures the SDK once with the credentials and HTTPS', () => {
    const { sdk, config } = fakeSdk()

    build(sdk)

    expect(config).toHaveBeenCalledOnce()
    expect(config).toHaveBeenCalledWith({
      cloud_name: 'demo-cloud',
      api_key: '123456789012345',
      api_secret: 'abcd',
      secure: true,
    })
  })

  describe('signUpload', () => {
    it('signs exactly folder and timestamp, and returns the shape the spec asks for', () => {
      const { sdk, signed } = fakeSdk()

      const result = build(sdk).signUpload()

      expect(signed).toHaveBeenCalledWith({ folder: 'jesi-laundry', timestamp: TIMESTAMP }, 'abcd')
      const expected = createHash('sha1')
        .update(`folder=jesi-laundry&timestamp=${TIMESTAMP}abcd`)
        .digest('hex')
      expect(result).toEqual({
        cloudName: 'demo-cloud',
        apiKey: '123456789012345',
        timestamp: TIMESTAMP,
        signature: expected,
        folder: 'jesi-laundry',
      })
    })

    it('never exposes the API secret', () => {
      const { sdk } = fakeSdk()

      expect(JSON.stringify(build(sdk).signUpload())).not.toContain('abcd"')
      expect(Object.keys(build(sdk).signUpload()).sort()).toEqual([
        'apiKey',
        'cloudName',
        'folder',
        'signature',
        'timestamp',
      ])
    })

    it('uses whole seconds for the timestamp', () => {
      const { sdk } = fakeSdk()
      const storage = createCloudinaryStorage({
        credentials: CREDENTIALS,
        folder: 'jesi-laundry',
        sdk,
        clock: () => new Date('2026-10-21T03:00:00.999Z'),
      })

      expect(storage.signUpload().timestamp).toBe(TIMESTAMP)
    })
  })

  describe('getResource', () => {
    it('looks up an uploaded image and maps the fields', async () => {
      const { sdk, resource } = fakeSdk()

      const result = await build(sdk).getResource('jesi-laundry/abc123')

      expect(resource).toHaveBeenCalledWith('jesi-laundry/abc123', {
        resource_type: 'image',
        type: 'upload',
      })
      expect(result).toEqual({
        publicId: 'jesi-laundry/abc123',
        url: resourceBody.secure_url,
        width: 1200,
        height: 800,
        format: 'jpg',
        bytes: 123456,
        resourceType: 'image',
        type: 'upload',
      })
    })

    it.each([
      [
        'the nested error shape',
        { rejects: { error: { message: 'Resource not found', http_code: 404 } } },
      ],
      ['the flat error shape', { rejects: { message: 'Resource not found', http_code: 404 } }],
    ])('returns null for a 404 in %s', async (_case, resource) => {
      const { sdk } = fakeSdk({ resource })

      await expect(build(sdk).getResource('jesi-laundry/missing')).resolves.toBeNull()
    })

    it.each([420, 429])('maps HTTP %i to a rate-limit error', async (code) => {
      const { sdk } = fakeSdk({
        resource: { rejects: { error: { message: 'Rate Limit Exceeded', http_code: code } } },
      })

      await expect(build(sdk).getResource('x')).rejects.toBeInstanceOf(RateLimitedError)
    })

    it('rethrows other failures with the status and message only, never the SDK request options', async () => {
      const sdkError = {
        request_options: {
          api_key: '123456789012345',
          headers: { Authorization: 'Basic c2VjcmV0' },
        },
        error: { message: 'Invalid cloud name', http_code: 401 },
      }
      const { sdk } = fakeSdk({ resource: { rejects: sdkError } })

      const error = await build(sdk)
        .getResource('x')
        .catch((caught: unknown) => caught)

      expect(error).toBeInstanceOf(Error)
      expect((error as Error).message).toBe('Cloudinary lookup failed (401): Invalid cloud name')
      expect(JSON.stringify(error)).not.toContain('123456789012345')
      expect(String((error as Error).stack)).not.toContain('c2VjcmV0')
    })

    it('rejects an unexpected response shape', async () => {
      const { sdk } = fakeSdk({ resource: { public_id: 'x' } })

      await expect(build(sdk).getResource('x')).rejects.toThrowError('unexpected response')
    })
  })

  describe('deleteResource', () => {
    it('destroys the image asset', async () => {
      const { sdk, destroy } = fakeSdk()

      await build(sdk).deleteResource('jesi-laundry/abc123')

      expect(destroy).toHaveBeenCalledWith('jesi-laundry/abc123', {
        resource_type: 'image',
        type: 'upload',
      })
    })

    it('treats an asset that is already gone as success', async () => {
      const { sdk } = fakeSdk({ destroy: { result: 'not found' } })

      await expect(build(sdk).deleteResource('x')).resolves.toBeUndefined()
    })

    it('fails for any other result and for SDK errors', async () => {
      await expect(
        build(fakeSdk({ destroy: { result: 'error' } }).sdk).deleteResource('x'),
      ).rejects.toThrowError('unexpected response')
      const { sdk } = fakeSdk()
      // eslint-disable-next-line @typescript-eslint/prefer-promise-reject-errors
      sdk.uploader.destroy = () => Promise.reject({ error: { message: 'boom', http_code: 500 } })
      await expect(build(sdk).deleteResource('x')).rejects.toThrowError(
        'Cloudinary delete failed (500): boom',
      )
    })
  })
})
