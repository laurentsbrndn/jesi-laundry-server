import { ValidationError } from '../../core/errors/app-error.js'
import type { MediaRepository } from './media.repository.js'

/** field name -> media id (or null/undefined when the field is not set). */
export type AssertMediaExists = (fields: Record<string, string | null | undefined>) => Promise<void>

/**
 * Other modules point at media by id (photoId, logoId, ...). Checking first turns a missing asset
 * into a 400 on that field instead of a foreign-key error.
 */
export function createAssertMediaExists(
  repository: Pick<MediaRepository, 'findExistingIds'>,
): AssertMediaExists {
  return async (fields) => {
    const entries = Object.entries(fields).filter(
      (entry): entry is [string, string] => typeof entry[1] === 'string',
    )
    if (entries.length === 0) return

    const existing = new Set(await repository.findExistingIds(entries.map(([, id]) => id)))
    const missing = entries.filter(([, id]) => !existing.has(id))
    if (missing.length > 0) {
      throw new ValidationError(
        missing.map(([field]) => ({
          path: `body.${field}`,
          message: 'No media with this id exists',
          code: 'custom',
        })),
      )
    }
  }
}
