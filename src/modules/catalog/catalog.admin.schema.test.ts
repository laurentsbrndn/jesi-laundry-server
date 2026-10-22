import { describe, expect, it } from 'vitest'
import {
  createCategoryBody,
  createPriceBody,
  createServiceBody,
  listServicesQuery,
  reorderServicesBody,
  updateCategoryBody,
  updatePriceBody,
  updateServiceBody,
} from './catalog.admin.schema.js'

const CATEGORY_ID = '0192f3a4-5b6c-7d8e-9f01-23456789abcd'
const validService = {
  categoryId: CATEGORY_ID,
  translations: { id: { name: ' Cuci   Kering ', summary: 'Cuci dan lipat' } },
}
const validPrice = {
  translations: { id: { label: 'Reguler 2 hari' } },
  unit: 'KG',
  price: 6000,
}

describe('category bodies', () => {
  it('normalizes the name and applies defaults', () => {
    expect(
      createCategoryBody.parse({ translations: { id: { name: '  Sepatu  &  Tas ' } } }),
    ).toEqual({
      translations: { id: { name: 'Sepatu & Tas' } },
      isActive: true,
    })
  })

  it('requires the default language and refuses an unsupported one', () => {
    expect(createCategoryBody.safeParse({ translations: { en: { name: 'Kilo' } } }).success).toBe(
      false,
    )
    expect(
      createCategoryBody.safeParse({
        translations: { id: { name: 'Kiloan' }, en: { name: 'By the Kilo' } },
      }).success,
    ).toBe(true)
    expect(
      createCategoryBody.safeParse({
        translations: { id: { name: 'Kiloan' }, fr: { name: 'Au kilo' } },
      }).success,
    ).toBe(false)
  })

  it.each([
    ['a one-letter name', { translations: { id: { name: 'A' } } }],
    ['a 101-letter name', { translations: { id: { name: 'a'.repeat(101) } } }],
    [
      'a 501-letter description',
      { translations: { id: { name: 'Kiloan', description: 'x'.repeat(501) } } },
    ],
    ['an uppercase slug', { translations: { id: { name: 'Kiloan' } }, slug: 'Kiloan' }],
  ])('rejects %s', (_case, body) => {
    expect(createCategoryBody.safeParse(body).success).toBe(false)
  })

  it('clears the description with null or an empty string', () => {
    expect(
      updateCategoryBody.parse({ translations: { en: { name: 'Kilo', description: null } } }),
    ).toEqual({ translations: { en: { name: 'Kilo', description: null } } })
    expect(
      updateCategoryBody.parse({ translations: { en: { name: 'Kilo', description: '  ' } } }),
    ).toEqual({ translations: { en: { name: 'Kilo', description: null } } })
  })

  it('requires at least one field to update', () => {
    expect(updateCategoryBody.safeParse({}).success).toBe(false)
  })
})

describe('service bodies', () => {
  it('applies defaults and normalizes text', () => {
    expect(createServiceBody.parse(validService)).toEqual({
      categoryId: CATEGORY_ID,
      translations: { id: { name: 'Cuci Kering', summary: 'Cuci dan lipat' } },
      isFeatured: false,
      isActive: true,
    })
  })

  it('keeps line breaks in the description and clears optional fields', () => {
    const parsed = createServiceBody.parse({
      ...validService,
      translations: {
        id: { name: 'Cuci', summary: 'Ringkas', description: 'Baris satu\r\nBaris dua' },
      },
      imageId: '',
    })
    expect(parsed.translations.id?.description).toBe('Baris satu\nBaris dua')
    expect(parsed.imageId).toBeNull()
  })

  it.each([
    ['no category', { ...validService, categoryId: undefined }],
    ['a non-UUID category', { ...validService, categoryId: 'abc' }],
    ['an empty summary', { ...validService, translations: { id: { name: 'Cuci', summary: '' } } }],
    [
      'a 201-letter summary',
      { ...validService, translations: { id: { name: 'Cuci', summary: 'x'.repeat(201) } } },
    ],
    [
      'a 5001-letter description',
      {
        ...validService,
        translations: { id: { name: 'Cuci', summary: 'Ok', description: 'x'.repeat(5001) } },
      },
    ],
    ['no default language', { ...validService, translations: { en: { name: 'W', summary: 'S' } } }],
    ['a non-UUID image', { ...validService, imageId: 'abc' }],
  ])('rejects %s', (_case, body) => {
    expect(createServiceBody.safeParse(body).success).toBe(false)
  })

  it('allows moving to another category and requires at least one field', () => {
    expect(updateServiceBody.parse({ categoryId: CATEGORY_ID })).toEqual({
      categoryId: CATEGORY_ID,
    })
    expect(updateServiceBody.safeParse({}).success).toBe(false)
  })

  it('parses list filters', () => {
    expect(listServicesQuery.parse({ isFeatured: 'true', categoryId: CATEGORY_ID })).toMatchObject({
      isFeatured: true,
      categoryId: CATEGORY_ID,
    })
    expect(listServicesQuery.safeParse({ categoryId: 'x' }).success).toBe(false)
  })

  it('needs a category with the ids when reordering', () => {
    expect(reorderServicesBody.safeParse({ ids: [CATEGORY_ID] }).success).toBe(false)
    expect(
      reorderServicesBody.safeParse({ categoryId: CATEGORY_ID, ids: [CATEGORY_ID] }).success,
    ).toBe(true)
  })
})

describe('price bodies', () => {
  it('applies defaults', () => {
    expect(createPriceBody.parse(validPrice)).toEqual({
      ...validPrice,
      isStartingPrice: false,
      isActive: true,
    })
  })

  it('accepts price 0 (free) and every unit', () => {
    for (const unit of ['KG', 'ITEM', 'PAIR', 'SQUARE_METER', 'SET']) {
      expect(createPriceBody.safeParse({ ...validPrice, unit, price: 0 }).success).toBe(true)
    }
  })

  it.each([
    ['a negative price', { price: -1 }],
    ['a fractional price', { price: 1.5 }],
    ['a price above 100 000 000', { price: 100_000_001 }],
    ['an unknown unit', { unit: 'LITER' }],
    ['a lowercase unit', { unit: 'kg' }],
    ['a one-letter label', { translations: { id: { label: 'A' } } }],
    ['no default language', { translations: { en: { label: 'Regular' } } }],
    ['a zero minimum quantity', { minQuantity: 0 }],
    ['a negative minimum quantity', { minQuantity: -2 }],
    ['a minimum quantity above 10 000', { minQuantity: 10_001 }],
    ['zero turnaround hours', { turnaroundHours: 0 }],
    ['fractional turnaround hours', { turnaroundHours: 1.5 }],
    ['turnaround above a year', { turnaroundHours: 8761 }],
    ['a 201-letter note', { translations: { id: { label: 'Reguler', note: 'x'.repeat(201) } } }],
  ])('rejects %s', (_case, override) => {
    expect(createPriceBody.safeParse({ ...validPrice, ...override }).success).toBe(false)
  })

  it('accepts fractional minimum quantities and clears optional fields', () => {
    expect(createPriceBody.parse({ ...validPrice, minQuantity: 2.5 }).minQuantity).toBe(2.5)
    expect(
      updatePriceBody.parse({
        minQuantity: null,
        turnaroundHours: '',
        translations: { en: { label: 'Regular', note: ' ' } },
      }),
    ).toEqual({
      minQuantity: null,
      turnaroundHours: null,
      translations: { en: { label: 'Regular', note: null } },
    })
  })

  it('requires at least one field to update', () => {
    expect(updatePriceBody.safeParse({}).success).toBe(false)
  })
})
