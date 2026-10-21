import { paginationQuery } from '../../core/utils/pagination.js'
import { booleanFlag } from '../../core/utils/query.js'

export const testimonialsQuery = paginationQuery.extend({ featured: booleanFlag.optional() })
