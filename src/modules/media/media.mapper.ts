/** Columns of a MediaAsset that are safe to expose; repositories select exactly these. */
export const mediaSelect = { url: true, width: true, height: true, altText: true } as const

export interface MediaRow {
  url: string
  width: number
  height: number
  altText: string | null
}

export interface MediaDto {
  url: string
  width: number
  height: number
  altText: string | null
}

export function toMediaDto(row: MediaRow): MediaDto {
  return { url: row.url, width: row.width, height: row.height, altText: row.altText }
}

export function toNullableMediaDto(row: MediaRow | null): MediaDto | null {
  return row === null ? null : toMediaDto(row)
}
