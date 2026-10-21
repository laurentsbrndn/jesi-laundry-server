import { describe, expect, it, vi } from 'vitest'
import type { PromotionRow, PromotionsRepository } from './promotions.repository.js'
import { createPromotionsService } from './promotions.service.js'

const row: PromotionRow = {
  title: 'Diskon Akhir Tahun',
  slug: 'diskon-akhir-tahun',
  description: null,
  badgeText: '20%',
  terms: null,
  startsAt: new Date('2026-12-01T00:00:00.000Z'),
  endsAt: new Date('2026-12-31T16:59:59.000Z'),
  image: null,
}

describe('promotions service', () => {
  it('queries with the injected clock and formats dates as ISO UTC strings', async () => {
    const now = new Date('2026-12-15T05:00:00.000Z')
    const findActiveAt = vi.fn().mockResolvedValue([row])
    const repository: PromotionsRepository = { findActiveAt }
    const service = createPromotionsService({ repository, now: () => now })

    const promotions = await service.listActive()

    expect(findActiveAt).toHaveBeenCalledWith(now)
    expect(promotions[0]).toMatchObject({
      slug: 'diskon-akhir-tahun',
      startsAt: '2026-12-01T00:00:00.000Z',
      endsAt: '2026-12-31T16:59:59.000Z',
    })
  })
})
