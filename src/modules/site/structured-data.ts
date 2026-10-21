import type { BusinessProfileDto } from '../business-profile/index.js'
import type { OutletDto } from '../outlets/index.js'

const SCHEMA_DAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
] as const

export interface PriceRange {
  min: number
  max: number
}

export interface StructuredDataInput {
  profile: BusinessProfileDto
  outlet: OutletDto | null
  siteUrl: string
  priceRange: PriceRange | null
}

/** "Rp5.000" with Indonesian thousands separators. */
function formatRupiah(amount: number): string {
  return `Rp${new Intl.NumberFormat('id-ID').format(amount)}`
}

function priceRangeText(range: PriceRange | null): string | undefined {
  if (range === null) return undefined
  return range.min === range.max
    ? formatRupiah(range.min)
    : `${formatRupiah(range.min)} - ${formatRupiah(range.max)}`
}

/** schema.org JSON-LD for a laundry business (type DryCleaningOrLaundry). */
export function buildStructuredData({
  profile,
  outlet,
  siteUrl,
  priceRange,
}: StructuredDataInput): Record<string, unknown> {
  const sameAs = [
    profile.social.instagramUrl,
    profile.social.tiktokUrl,
    profile.social.facebookUrl,
    profile.social.googleBusinessUrl,
  ].filter((url): url is string => url !== null && url !== '')
  const price = priceRangeText(priceRange)
  const telephone = outlet?.contact.phone ?? profile.phone ?? profile.whatsappNumber

  return {
    '@context': 'https://schema.org',
    '@type': 'DryCleaningOrLaundry',
    name: profile.name,
    url: siteUrl,
    ...(profile.logo !== null && { logo: profile.logo.url }),
    ...((profile.ogImage ?? outlet?.photo ?? null) !== null && {
      image: (profile.ogImage ?? outlet?.photo)?.url,
    }),
    telephone,
    ...(profile.email !== null && { email: profile.email }),
    ...(outlet !== null && {
      address: {
        '@type': 'PostalAddress',
        streetAddress: outlet.address.line,
        ...(outlet.address.village !== null && { addressLocality: outlet.address.village }),
        addressRegion: outlet.address.province,
        ...(outlet.address.postalCode !== null && { postalCode: outlet.address.postalCode }),
        addressCountry: 'ID',
      },
      geo: {
        '@type': 'GeoCoordinates',
        latitude: outlet.location.lat,
        longitude: outlet.location.lng,
      },
      hasMap: outlet.location.googleMapsUrl ?? outlet.location.searchUrl,
      openingHoursSpecification: outlet.operatingHours
        .filter((hours) => !hours.isClosed && hours.opensAt !== null && hours.closesAt !== null)
        .map((hours) => ({
          '@type': 'OpeningHoursSpecification',
          dayOfWeek: SCHEMA_DAYS[hours.dayOfWeek - 1],
          opens: hours.opensAt,
          closes: hours.closesAt,
        })),
    }),
    ...(sameAs.length > 0 && { sameAs }),
    ...(price !== undefined && { priceRange: price }),
  }
}
