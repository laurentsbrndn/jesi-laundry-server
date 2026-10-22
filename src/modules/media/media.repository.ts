import type { DbTransaction } from '../../core/db/transaction.js'
import { DEFAULT_LOCALE } from '../../core/i18n/locales.js'
import { defaultTranslation } from '../../core/i18n/pick.js'

/** The Prisma client and an open transaction both fit this shape. */
type MediaDb = Pick<
  DbTransaction,
  | 'mediaAsset'
  | 'businessProfile'
  | 'outlet'
  | 'service'
  | 'testimonial'
  | 'galleryItem'
  | 'promotion'
  | 'article'
>

/** Cap per kind and overall, so a very popular asset cannot produce a huge error body. */
export const MAX_USAGES_LISTED = 50

const adminSelect = {
  id: true,
  publicId: true,
  url: true,
  width: true,
  height: true,
  format: true,
  bytes: true,
  altText: true,
  createdAt: true,
  updatedAt: true,
  uploadedBy: { select: { id: true, name: true } },
  _count: {
    select: {
      businessLogos: true,
      businessOgImages: true,
      outlets: true,
      services: true,
      testimonials: true,
      galleryItems: true,
      promotions: true,
      articles: true,
    },
  },
} as const

export interface NewMediaAsset {
  publicId: string
  url: string
  width: number
  height: number
  format: string
  bytes: number
  altText?: string | null
  uploadedById: string
}

export type MediaUsageType =
  | 'business_logo'
  | 'business_og_image'
  | 'outlet_photo'
  | 'service_image'
  | 'testimonial_avatar'
  | 'gallery_item'
  | 'promotion_image'
  | 'article_cover'

export interface MediaUsage {
  type: MediaUsageType
  id: string
  name: string
}

/** Usages are named in the default language. */
const defaultOnly = { locale: DEFAULT_LOCALE } as const

export function createMediaRepository(client: MediaDb) {
  return {
    async findPage(filter: { q?: string; skip: number; take: number }) {
      const where =
        filter.q === undefined
          ? {}
          : {
              OR: [
                { publicId: { contains: filter.q, mode: 'insensitive' as const } },
                { altText: { contains: filter.q, mode: 'insensitive' as const } },
              ],
            }
      const [items, total] = await Promise.all([
        client.mediaAsset.findMany({
          where,
          orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
          skip: filter.skip,
          take: filter.take,
          select: adminSelect,
        }),
        client.mediaAsset.count({ where }),
      ])
      return { items, total }
    },

    findById(id: string, tx?: MediaDb) {
      return (tx ?? client).mediaAsset.findUnique({ where: { id }, select: adminSelect })
    },

    /** Which of these ids belong to existing media. */
    async findExistingIds(ids: readonly string[]): Promise<string[]> {
      const rows = await client.mediaAsset.findMany({
        where: { id: { in: [...ids] } },
        select: { id: true },
      })
      return rows.map((row) => row.id)
    },

    async publicIdExists(publicId: string): Promise<boolean> {
      const row = await client.mediaAsset.findUnique({ where: { publicId }, select: { id: true } })
      return row !== null
    },

    create(data: NewMediaAsset, tx: MediaDb) {
      return tx.mediaAsset.create({ data, select: adminSelect })
    },

    updateAltText(id: string, altText: string | null, tx: MediaDb) {
      return tx.mediaAsset.update({ where: { id }, data: { altText }, select: adminSelect })
    },

    async delete(id: string, tx: MediaDb): Promise<void> {
      await tx.mediaAsset.delete({ where: { id }, select: { id: true } })
    },

    /** Everything that points at this asset, so a delete can explain why it is refused. */
    async findUsages(id: string, tx: MediaDb): Promise<MediaUsage[]> {
      const take = MAX_USAGES_LISTED
      const [profiles, outlets, services, testimonials, galleryItems, promotions, articles] =
        await Promise.all([
          tx.businessProfile.findMany({
            where: { OR: [{ logoId: id }, { ogImageId: id }] },
            take,
            select: { id: true, name: true, logoId: true, ogImageId: true },
          }),
          tx.outlet.findMany({ where: { photoId: id }, take, select: { id: true, name: true } }),
          tx.service.findMany({
            where: { imageId: id },
            take,
            select: {
              id: true,
              translations: { where: defaultOnly, select: { locale: true, name: true } },
            },
          }),
          tx.testimonial.findMany({
            where: { avatarId: id },
            take,
            select: { id: true, customerName: true },
          }),
          tx.galleryItem.findMany({
            where: { mediaId: id },
            take,
            select: {
              id: true,
              translations: { where: defaultOnly, select: { locale: true, caption: true } },
            },
          }),
          tx.promotion.findMany({
            where: { imageId: id },
            take,
            select: {
              id: true,
              translations: { where: defaultOnly, select: { locale: true, title: true } },
            },
          }),
          tx.article.findMany({ where: { coverId: id }, take, select: { id: true, title: true } }),
        ])

      const usages: MediaUsage[] = [
        ...profiles.flatMap((profile) => [
          ...(profile.logoId === id
            ? [{ type: 'business_logo' as const, id: String(profile.id), name: profile.name }]
            : []),
          ...(profile.ogImageId === id
            ? [{ type: 'business_og_image' as const, id: String(profile.id), name: profile.name }]
            : []),
        ]),
        ...outlets.map((row) => ({ type: 'outlet_photo' as const, id: row.id, name: row.name })),
        ...services.map((row) => ({
          type: 'service_image' as const,
          id: row.id,
          name: defaultTranslation(row.translations)?.name ?? row.id,
        })),
        ...testimonials.map((row) => ({
          type: 'testimonial_avatar' as const,
          id: row.id,
          name: row.customerName,
        })),
        ...galleryItems.map((row) => ({
          type: 'gallery_item' as const,
          id: row.id,
          name:
            defaultTranslation(row.translations)?.caption ?? `Gallery item ${row.id.slice(0, 8)}`,
        })),
        ...promotions.map((row) => ({
          type: 'promotion_image' as const,
          id: row.id,
          name: defaultTranslation(row.translations)?.title ?? row.id,
        })),
        ...articles.map((row) => ({ type: 'article_cover' as const, id: row.id, name: row.title })),
      ]
      return usages.slice(0, MAX_USAGES_LISTED)
    },
  }
}

export type MediaRepository = ReturnType<typeof createMediaRepository>
export type MediaAdminRow = NonNullable<Awaited<ReturnType<MediaRepository['findById']>>>
