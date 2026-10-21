import type { PrismaClient } from '../../generated/prisma/client.js'
import { mediaSelect } from '../media/index.js'

type PromotionsClient = Pick<PrismaClient, 'promotion'>

/** Hard cap so the list is never unbounded. */
const MAX_PROMOTIONS = 100

export function createPromotionsRepository(client: PromotionsClient) {
  return {
    /** Active promotions whose window contains `now`. */
    findActiveAt(now: Date) {
      return client.promotion.findMany({
        where: { isActive: true, startsAt: { lte: now }, endsAt: { gte: now } },
        orderBy: [{ sortOrder: 'asc' }, { startsAt: 'desc' }],
        take: MAX_PROMOTIONS,
        select: {
          title: true,
          slug: true,
          description: true,
          badgeText: true,
          terms: true,
          startsAt: true,
          endsAt: true,
          image: { select: mediaSelect },
        },
      })
    },
  }
}

export type PromotionsRepository = ReturnType<typeof createPromotionsRepository>
export type PromotionRow = Awaited<ReturnType<PromotionsRepository['findActiveAt']>>[number]
