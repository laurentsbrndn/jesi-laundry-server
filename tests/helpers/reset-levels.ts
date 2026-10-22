/**
 * The order in which `resetDatabase` empties the tables, as groups ("levels"). The tables of one level
 * are emptied at the same time; a level starts only when the previous one is finished. A table that
 * is protected by `onDelete: Restrict` must come in a level before the table it protects, and every
 * model of the Prisma schema must be listed (tests/helpers/reset-levels.test.ts checks both).
 *
 * Names are the Prisma client's model accessors (`prisma.auditLog`, ...). Pure data on purpose: it has
 * no imports, so a database-free test can read it.
 */
export const RESET_LEVELS = [
  // Children of everything else.
  [
    'auditLog',
    'adminSession',
    'rateLimitCounter',
    'serviceCategoryTranslation',
    'serviceTranslation',
    'servicePriceTranslation',
    'faqTranslation',
    'testimonialTranslation',
    'promotionTranslation',
    'galleryItemTranslation',
    'businessProfileTranslation',
    'inquiry',
    'testimonial',
    'servicePrice',
    'galleryItem',
    'promotion',
    'article',
    'faq',
    'operatingHour',
    'serviceArea',
    'businessProfile',
  ],
  // Services (protect categories) and outlets.
  ['service', 'outlet'],
  // Categories and images, which nothing points at any more.
  ['serviceCategory', 'mediaAsset'],
  // Admin accounts are referenced by media, audit rows, sessions, and inquiries.
  ['adminUser'],
] as const

export type ResetModel = (typeof RESET_LEVELS)[number][number]
