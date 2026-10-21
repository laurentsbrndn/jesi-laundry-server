const MAX_HEADER_LENGTH = 8192

function decode(value: string): string {
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}

/**
 * Parses a Cookie request header into a name -> value map. Never throws: malformed pairs are skipped,
 * percent-encoding that cannot be decoded is kept as-is, surrounding double quotes are removed, and
 * the first occurrence of a duplicate name wins. Input beyond 8 KiB is ignored.
 */
export function parseCookies(header: string | undefined): Map<string, string> {
  const cookies = new Map<string, string>()
  if (header === undefined || header === '') return cookies

  for (const pair of header.slice(0, MAX_HEADER_LENGTH).split(';')) {
    const separator = pair.indexOf('=')
    if (separator === -1) continue
    const name = pair.slice(0, separator).trim()
    if (name === '' || cookies.has(name)) continue
    let value = pair.slice(separator + 1).trim()
    if (value.length >= 2 && value.startsWith('"') && value.endsWith('"')) {
      value = value.slice(1, -1)
    }
    cookies.set(name, decode(value))
  }
  return cookies
}
