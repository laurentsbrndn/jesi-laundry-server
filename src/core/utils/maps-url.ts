interface Point {
  lat: number
  lng: number
  googlePlaceId?: string | null
}

const BASE = 'https://www.google.com/maps'

function withPlaceId(
  params: URLSearchParams,
  key: string,
  googlePlaceId: string | null | undefined,
) {
  if (googlePlaceId !== undefined && googlePlaceId !== null && googlePlaceId !== '') {
    params.set(key, googlePlaceId)
  }
}

/** Google Maps "Directions" URL; no API key involved (spec §11). */
export function directionsUrl({ lat, lng, googlePlaceId }: Point): string {
  const params = new URLSearchParams({ api: '1', destination: `${lat},${lng}` })
  withPlaceId(params, 'destination_place_id', googlePlaceId)
  return `${BASE}/dir/?${params.toString().replaceAll('+', '%20')}`
}

/** Google Maps "Search" URL that opens the place. */
export function searchUrl({ lat, lng, googlePlaceId }: Point): string {
  const params = new URLSearchParams({ api: '1', query: `${lat},${lng}` })
  withPlaceId(params, 'query_place_id', googlePlaceId)
  return `${BASE}/search/?${params.toString().replaceAll('+', '%20')}`
}
