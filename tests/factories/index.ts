import type { PrismaClient } from '../../src/generated/prisma/client.js'

let counter = 0
const next = (): number => {
  counter += 1
  return counter
}

type Overrides<T> = Partial<T>

export function createMedia(prisma: PrismaClient, overrides: Overrides<{ publicId: string }> = {}) {
  const n = next()
  return prisma.mediaAsset.create({
    data: {
      publicId: overrides.publicId ?? `jesi-laundry/test-${n}`,
      url: `https://res.cloudinary.com/demo/image/upload/test-${n}.jpg`,
      width: 1200,
      height: 800,
      format: 'jpg',
      bytes: 123456,
      altText: `Foto ${n}`,
    },
  })
}

/** Extra texts of a factory row in another language, e.g. `{ en: { name: 'Wash' } }`. */
type MoreTexts<T> = Record<string, T>

const moreTexts = <T extends object>(more: MoreTexts<T> | undefined) =>
  Object.entries(more ?? {}).map(([locale, text]) => ({ locale, ...text }))

type ProfileOverrides = Partial<{
  name: string
  whatsappNumber: string
  email: string
  phone: string
  legalName: string
  instagramUrl: string
  foundedYear: number
  logoId: string
  ogImageId: string
  /** Overrides the Indonesian texts. */
  tagline: string
  about: string
  whatsappGreeting: string
  metaTitle: string
  metaDescription: string
  /** Texts in other languages. */
  moreTexts: MoreTexts<{
    tagline?: string
    about?: string
    whatsappGreeting?: string
    metaTitle?: string
    metaDescription?: string
  }>
}>

export function createBusinessProfile(prisma: PrismaClient, overrides: ProfileOverrides = {}) {
  const {
    tagline,
    about,
    whatsappGreeting,
    metaTitle,
    metaDescription,
    moreTexts: more,
    ...scalars
  } = overrides
  return prisma.businessProfile.create({
    data: {
      id: 1,
      name: 'Jesi Laundry',
      whatsappNumber: '+6281200000000',
      instagramUrl: 'https://instagram.com/jesi',
      ...scalars,
      translations: {
        create: [
          {
            locale: 'id',
            whatsappGreeting: whatsappGreeting ?? 'Halo Jesi',
            ...(tagline !== undefined && { tagline }),
            ...(about !== undefined && { about }),
            ...(metaTitle !== undefined && { metaTitle }),
            ...(metaDescription !== undefined && { metaDescription }),
          },
          ...moreTexts(more),
        ],
      },
    },
  })
}

export function createOutlet(
  prisma: PrismaClient,
  overrides: Overrides<{
    name: string
    slug: string
    isPrimary: boolean
    isActive: boolean
    sortOrder: number
    whatsappNumber: string
    googlePlaceId: string
  }> = {},
) {
  const n = next()
  return prisma.outlet.create({
    data: {
      name: overrides.name ?? `Outlet ${n}`,
      slug: overrides.slug ?? `outlet-${n}`,
      addressLine: 'Jl. Contoh No. 1',
      district: 'Kecamatan Contoh',
      city: 'Jakarta',
      province: 'DKI Jakarta',
      latitude: -6.2,
      longitude: 106.816666,
      isPrimary: overrides.isPrimary ?? false,
      isActive: overrides.isActive ?? true,
      sortOrder: overrides.sortOrder ?? 0,
      ...(overrides.whatsappNumber !== undefined && { whatsappNumber: overrides.whatsappNumber }),
      ...(overrides.googlePlaceId !== undefined && { googlePlaceId: overrides.googlePlaceId }),
    },
  })
}

export function createOperatingHours(
  prisma: PrismaClient,
  outletId: string,
  hours: {
    dayOfWeek: number
    opensAtMinute?: number
    closesAtMinute?: number
    isClosed?: boolean
  }[],
) {
  return prisma.operatingHour.createMany({
    data: hours.map((day) => ({
      outletId,
      dayOfWeek: day.dayOfWeek,
      isClosed: day.isClosed ?? false,
      opensAtMinute: day.isClosed === true ? null : (day.opensAtMinute ?? 420),
      closesAtMinute: day.isClosed === true ? null : (day.closesAtMinute ?? 1260),
    })),
  })
}

export function createServiceArea(
  prisma: PrismaClient,
  outletId: string,
  overrides: Overrides<{
    name: string
    isActive: boolean
    sortOrder: number
    deliveryFee: number
  }> = {},
) {
  const n = next()
  return prisma.serviceArea.create({
    data: {
      outletId,
      name: overrides.name ?? `Area ${n}`,
      deliveryFee: overrides.deliveryFee ?? 5000,
      isActive: overrides.isActive ?? true,
      sortOrder: overrides.sortOrder ?? 0,
    },
  })
}

export function createCategory(
  prisma: PrismaClient,
  overrides: Overrides<{
    name: string
    slug: string
    isActive: boolean
    sortOrder: number
    description: string
    moreTexts: MoreTexts<{ name: string; description?: string }>
  }> = {},
) {
  const n = next()
  return prisma.serviceCategory.create({
    data: {
      slug: overrides.slug ?? `kategori-${n}`,
      isActive: overrides.isActive ?? true,
      sortOrder: overrides.sortOrder ?? 0,
      translations: {
        create: [
          {
            locale: 'id',
            name: overrides.name ?? `Kategori ${n}`,
            ...(overrides.description !== undefined && { description: overrides.description }),
          },
          ...moreTexts(overrides.moreTexts),
        ],
      },
    },
  })
}

export function createService(
  prisma: PrismaClient,
  categoryId: string,
  overrides: Overrides<{
    name: string
    slug: string
    isActive: boolean
    isFeatured: boolean
    sortOrder: number
    description: string
    imageId: string
    moreTexts: MoreTexts<{ name: string; summary: string; description?: string }>
  }> = {},
  prices: {
    label?: string
    price: number
    isActive?: boolean
    sortOrder?: number
    unit?: 'KG' | 'ITEM' | 'PAIR' | 'SQUARE_METER' | 'SET'
    moreTexts?: MoreTexts<{ label: string; note?: string }>
  }[] = [{ price: 6000 }],
) {
  const n = next()
  return prisma.service.create({
    data: {
      categoryId,
      slug: overrides.slug ?? `layanan-${n}`,
      isActive: overrides.isActive ?? true,
      isFeatured: overrides.isFeatured ?? false,
      sortOrder: overrides.sortOrder ?? 0,
      ...(overrides.imageId !== undefined && { imageId: overrides.imageId }),
      translations: {
        create: [
          {
            locale: 'id',
            name: overrides.name ?? `Layanan ${n}`,
            summary: 'Ringkasan layanan',
            ...(overrides.description !== undefined && { description: overrides.description }),
          },
          ...moreTexts(overrides.moreTexts),
        ],
      },
      prices: {
        create: prices.map((price, index) => ({
          unit: price.unit ?? 'KG',
          price: price.price,
          isActive: price.isActive ?? true,
          sortOrder: price.sortOrder ?? index,
          translations: {
            create: [
              { locale: 'id', label: price.label ?? `Varian ${index + 1}` },
              ...moreTexts(price.moreTexts),
            ],
          },
        })),
      },
    },
  })
}

export function createTestimonial(
  prisma: PrismaClient,
  overrides: Overrides<{
    customerName: string
    status: 'PENDING' | 'APPROVED' | 'REJECTED'
    isFeatured: boolean
    sortOrder: number
    serviceId: string
    rating: number
    moreTexts: MoreTexts<{ content: string; customerLabel?: string }>
  }> = {},
) {
  const n = next()
  return prisma.testimonial.create({
    data: {
      customerName: overrides.customerName ?? `Pelanggan ${n}`,
      rating: overrides.rating ?? 5,
      translations: {
        create: [
          { locale: 'id', content: `Layanan sangat baik ${n}` },
          ...moreTexts(overrides.moreTexts),
        ],
      },
      status: overrides.status ?? 'APPROVED',
      isFeatured: overrides.isFeatured ?? false,
      sortOrder: overrides.sortOrder ?? 0,
      ...(overrides.serviceId !== undefined && { serviceId: overrides.serviceId }),
    },
  })
}

export function createGalleryItem(
  prisma: PrismaClient,
  mediaId: string,
  overrides: Overrides<{
    isPublished: boolean
    sortOrder: number
    caption: string
    moreTexts: MoreTexts<{ caption: string }>
  }> = {},
) {
  return prisma.galleryItem.create({
    data: {
      mediaId,
      translations: {
        create: [
          { locale: 'id', caption: overrides.caption ?? 'Keterangan foto' },
          ...moreTexts(overrides.moreTexts),
        ],
      },
      isPublished: overrides.isPublished ?? true,
      sortOrder: overrides.sortOrder ?? 0,
    },
  })
}

export function createFaq(
  prisma: PrismaClient,
  overrides: Overrides<{
    question: string
    isPublished: boolean
    sortOrder: number
    moreTexts: MoreTexts<{ question: string; answer: string }>
  }> = {},
) {
  const n = next()
  return prisma.faq.create({
    data: {
      translations: {
        create: [
          {
            locale: 'id',
            question: overrides.question ?? `Pertanyaan ${n}?`,
            answer: `Jawaban ${n}`,
          },
          ...moreTexts(overrides.moreTexts),
        ],
      },
      isPublished: overrides.isPublished ?? true,
      sortOrder: overrides.sortOrder ?? 0,
    },
  })
}

export function createPromotion(
  prisma: PrismaClient,
  overrides: Overrides<{
    title: string
    slug: string
    isActive: boolean
    startsAt: Date
    endsAt: Date
    sortOrder: number
    moreTexts: MoreTexts<{ title: string; description?: string }>
  }> = {},
) {
  const n = next()
  const day = 24 * 60 * 60 * 1000
  return prisma.promotion.create({
    data: {
      slug: overrides.slug ?? `promo-${n}`,
      translations: {
        create: [
          { locale: 'id', title: overrides.title ?? `Promo ${n}` },
          ...moreTexts(overrides.moreTexts),
        ],
      },
      isActive: overrides.isActive ?? true,
      startsAt: overrides.startsAt ?? new Date(Date.now() - day),
      endsAt: overrides.endsAt ?? new Date(Date.now() + day),
      sortOrder: overrides.sortOrder ?? 0,
    },
  })
}
