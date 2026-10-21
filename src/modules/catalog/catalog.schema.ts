import { paginationQuery } from '../../core/utils/pagination.js'
import { booleanFlag } from '../../core/utils/query.js'
import { slugParams, slugSchema } from '../../core/utils/slug.js'

export const serviceSlugParams = slugParams

export const servicesQuery = paginationQuery.extend({
  category: slugSchema.optional(),
  featured: booleanFlag.optional(),
})
