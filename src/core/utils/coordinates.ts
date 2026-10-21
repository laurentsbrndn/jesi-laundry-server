/** Rough bounding box of Indonesia, used only to warn about a probably mistyped location. */
const INDONESIA = { minLat: -11, maxLat: 6, minLng: 95, maxLng: 141 } as const

export function isInsideIndonesia(latitude: number, longitude: number): boolean {
  return (
    latitude >= INDONESIA.minLat &&
    latitude <= INDONESIA.maxLat &&
    longitude >= INDONESIA.minLng &&
    longitude <= INDONESIA.maxLng
  )
}
