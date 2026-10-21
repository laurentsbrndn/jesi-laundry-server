import { z } from 'zod'

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

export const slugSchema = z.string().max(170).regex(SLUG_PATTERN, 'Must be a lowercase slug')

/** Route params for endpoints addressed by slug, e.g. GET /services/:slug. */
export const slugParams = z.object({ slug: slugSchema })
