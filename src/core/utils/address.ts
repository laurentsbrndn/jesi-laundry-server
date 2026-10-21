interface AddressParts {
  line: string
  village: string | null
  district: string
  city: string
  province: string
  postalCode: string | null
}

/** "line, village, district, city, province postalCode", skipping empty parts (spec §11). */
export function formatFullAddress(address: AddressParts): string {
  const head = [address.line, address.village, address.district, address.city, address.province]
    .filter((part): part is string => part !== null && part.trim() !== '')
    .join(', ')
  return address.postalCode === null || address.postalCode === ''
    ? head
    : `${head} ${address.postalCode}`
}
