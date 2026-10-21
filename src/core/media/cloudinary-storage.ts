import { v2 as cloudinary } from 'cloudinary'
import { z } from 'zod'
import { RateLimitedError } from '../errors/app-error.js'
import type { MediaStorage, StoredResource, UploadSignature } from './media-storage.js'

export interface CloudinaryCredentials {
  cloudName: string
  apiKey: string
  apiSecret: string
}

/** The small part of the Cloudinary SDK this adapter uses, so tests can pass a fake. */
export interface CloudinarySdk {
  config(options: {
    cloud_name: string
    api_key: string
    api_secret: string
    secure: boolean
  }): unknown
  utils: { api_sign_request(params: Record<string, unknown>, apiSecret: string): string }
  api: { resource(publicId: string, options: Record<string, unknown>): Promise<unknown> }
  uploader: { destroy(publicId: string, options: Record<string, unknown>): Promise<unknown> }
}

interface CloudinaryStorageOptions {
  credentials: CloudinaryCredentials
  folder: string
  sdk?: CloudinarySdk
  clock?: () => Date
}

const resourceResponse = z.object({
  public_id: z.string(),
  secure_url: z.string(),
  width: z.number(),
  height: z.number(),
  format: z.string(),
  bytes: z.number(),
  resource_type: z.string(),
  type: z.string(),
})

const destroyResponse = z.object({ result: z.string() })

/** Pulls the HTTP status out of the two error shapes the SDK rejects with. */
function statusOf(error: unknown): number | undefined {
  const candidate = error as { http_code?: unknown; error?: { http_code?: unknown } } | null
  const code = candidate?.error?.http_code ?? candidate?.http_code
  return typeof code === 'number' ? code : undefined
}

/**
 * SDK errors carry the request options (including the API key), so they are never rethrown or
 * logged as they are: only the status and Cloudinary's message survive.
 */
function describe(error: unknown): string {
  const candidate = error as { message?: unknown; error?: { message?: unknown } } | null
  const message = candidate?.error?.message ?? candidate?.message
  return typeof message === 'string' ? message.slice(0, 200) : 'unknown error'
}

function failure(action: string, error: unknown): Error {
  const status = statusOf(error)
  if (status === 420 || status === 429)
    return new RateLimitedError('Cloudinary is rate limiting requests')
  return new Error(`Cloudinary ${action} failed (${status ?? 'no status'}): ${describe(error)}`)
}

export function createCloudinaryStorage({
  credentials,
  folder,
  sdk = cloudinary,
  clock = () => new Date(),
}: CloudinaryStorageOptions): MediaStorage {
  sdk.config({
    cloud_name: credentials.cloudName,
    api_key: credentials.apiKey,
    api_secret: credentials.apiSecret,
    secure: true,
  })

  return {
    folder,

    signUpload(): UploadSignature {
      const timestamp = Math.floor(clock().getTime() / 1000)
      // Everything the browser sends except file and api_key is signed: here just folder and timestamp.
      const signature = sdk.utils.api_sign_request({ folder, timestamp }, credentials.apiSecret)
      return {
        cloudName: credentials.cloudName,
        apiKey: credentials.apiKey,
        timestamp,
        signature,
        folder,
      }
    },

    async getResource(publicId: string): Promise<StoredResource | null> {
      let raw: unknown
      try {
        raw = await sdk.api.resource(publicId, { resource_type: 'image', type: 'upload' })
      } catch (error) {
        if (statusOf(error) === 404) return null
        throw failure('lookup', error)
      }
      const parsed = resourceResponse.safeParse(raw)
      if (!parsed.success) throw new Error('Cloudinary lookup returned an unexpected response')
      const resource = parsed.data
      return {
        publicId: resource.public_id,
        url: resource.secure_url,
        width: resource.width,
        height: resource.height,
        format: resource.format,
        bytes: resource.bytes,
        resourceType: resource.resource_type,
        type: resource.type,
      }
    },

    async deleteResource(publicId: string): Promise<void> {
      let raw: unknown
      try {
        raw = await sdk.uploader.destroy(publicId, { resource_type: 'image', type: 'upload' })
      } catch (error) {
        throw failure('delete', error)
      }
      const parsed = destroyResponse.safeParse(raw)
      if (!parsed.success || (parsed.data.result !== 'ok' && parsed.data.result !== 'not found')) {
        throw new Error('Cloudinary delete returned an unexpected response')
      }
    },
  }
}
