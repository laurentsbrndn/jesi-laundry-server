import { vi } from 'vitest'
import type { MediaStorage, StoredResource } from '../../src/core/media/media-storage.js'

export const FAKE_FOLDER = 'jesi-laundry'
export const FAKE_SECRET = 'fake-api-secret-do-not-leak'

export function storedResource(overrides: Partial<StoredResource> = {}): StoredResource {
  const publicId = overrides.publicId ?? `${FAKE_FOLDER}/abc123`
  return {
    publicId,
    url: `https://res.cloudinary.com/fake-cloud/image/upload/v1/${publicId}.jpg`,
    width: 1200,
    height: 800,
    format: 'jpg',
    bytes: 123_456,
    resourceType: 'image',
    type: 'upload',
    ...overrides,
  }
}

/** A Cloudinary stand-in: tests choose which public ids "exist" and watch what gets deleted. */
export function createFakeStorage(
  assets: StoredResource[] = [],
  options: { deleteFails?: boolean } = {},
) {
  const existing = new Map(assets.map((asset) => [asset.publicId, asset]))
  const getResource = vi.fn((publicId: string) => Promise.resolve(existing.get(publicId) ?? null))
  const deleteResource = vi.fn((publicId: string) => {
    if (options.deleteFails === true) return Promise.reject(new Error('Cloudinary is down'))
    existing.delete(publicId)
    return Promise.resolve()
  })
  const signUpload = vi.fn(() => ({
    cloudName: 'fake-cloud',
    apiKey: '000000000000000',
    timestamp: 1_700_000_000,
    signature: 'fake-signature',
    folder: FAKE_FOLDER,
  }))
  const storage: MediaStorage = { folder: FAKE_FOLDER, signUpload, getResource, deleteResource }
  return { storage, getResource, deleteResource, signUpload, existing }
}
