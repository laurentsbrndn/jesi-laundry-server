import { describe, expect, it, vi } from 'vitest'
import type { PromotionRow, PromotionsRepository } from './promotions.repository.js'
import { createPromotionsService } from './promotions.service.js'

const row: PromotionRow = {
  slug: 'diskon-akhir-tahun',
  translations: [
    { locale: 'id', title: 'Diskon Akhir Tahun', description: null, badgeText: '20%', terms: null },
    {
      locale: 'en',
      title: 'Year-end Discount',
      description: null,
      badgeText: '20% off',
      terms: null,
    },
  ],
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

    const promotions = await service.listActive('id')

    expect(findActiveAt).toHaveBeenCalledWith(now, 'id')
    expect(promotions[0]).toMatchObject({
      slug: 'diskon-akhir-tahun',
      title: 'Diskon Akhir Tahun',
      fallback: false,
      startsAt: '2026-12-01T00:00:00.000Z',
      endsAt: '2026-12-31T16:59:59.000Z',
    })
  })

  it('shows the requested language, or the default one flagged as a fallback', async () => {
    const findActiveAt = vi
      .fn()
      .mockResolvedValue([row, { ...row, translations: [row.translations[0]] }])
    const service = createPromotionsService({
      repository: { findActiveAt },
      now: () => new Date(),
    })

    const promotions = await service.listActive('en')

    expect(promotions[0]).toMatchObject({
      title: 'Year-end Discount',
      badgeText: '20% off',
      fallback: false,
    })
    expect(promotions[1]).toMatchObject({
      title: 'Diskon Akhir Tahun',
      badgeText: '20%',
      fallback: true,
    })
  })
})
