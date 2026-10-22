import { translationFilter } from '../../core/i18n/pick.js'
import type { PrismaClient } from '../../generated/prisma/client.js'

type FaqsClient = Pick<PrismaClient, 'faq'>

/** Hard cap so the list is never unbounded. */
const MAX_FAQS = 100

export function createFaqsRepository(client: FaqsClient) {
  return {
    findPublished(locale: string) {
      return client.faq.findMany({
        where: { isPublished: true },
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
        take: MAX_FAQS,
        select: {
          id: true,
          translations: {
            where: translationFilter(locale),
            select: { locale: true, question: true, answer: true },
          },
        },
      })
    },
  }
}

export type FaqsRepository = ReturnType<typeof createFaqsRepository>
export type FaqRow = Awaited<ReturnType<FaqsRepository['findPublished']>>[number]
