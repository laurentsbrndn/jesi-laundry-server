import type { MediaAdminRow } from './media.repository.js'

/** Admin view of an asset. Nothing from the storage credentials ever appears here. */
export interface MediaAdminDto {
  id: string
  publicId: string
  url: string
  width: number
  height: number
  format: string
  bytes: number
  altText: string | null
  /** How many records (logo, outlet, service, gallery, ...) point at this asset. */
  usageCount: number
  uploadedBy: { id: string; name: string } | null
  /** ISO 8601 UTC. */
  createdAt: string
  updatedAt: string
}

export function toMediaAdminDto(row: MediaAdminRow): MediaAdminDto {
  return {
    id: row.id,
    publicId: row.publicId,
    url: row.url,
    width: row.width,
    height: row.height,
    format: row.format,
    bytes: row.bytes,
    altText: row.altText,
    usageCount: Object.values(row._count).reduce((sum, count) => sum + count, 0),
    uploadedBy:
      row.uploadedBy === null ? null : { id: row.uploadedBy.id, name: row.uploadedBy.name },
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }
}
