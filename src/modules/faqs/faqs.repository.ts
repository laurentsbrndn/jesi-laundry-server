import type { PrismaClient } from '../../generated/prisma/client.js'

type FaqsClient = Pick<PrismaClient, 'faq'>

/** Hard cap so the list is never unbounded. */
const MAX_FAQS = 100

export function createFaqsRepository(client: FaqsClient) {
  return {
    findPublished() {
      return client.faq.findMany({
        where: { isPublished: true },
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
        take: MAX_FAQS,
        select: { id: true, question: true, answer: true },
      })
    },
  }
}

export type FaqsRepository = ReturnType<typeof createFaqsRepository>
