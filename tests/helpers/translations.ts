/**
 * Moves the visitor-facing texts of a request body into `translations.id`, so a test can keep
 * writing `{ name, summary }` while the API takes `{ translations: { id: { name, summary } } }`.
 * A body that already has `translations` is left alone. `keys` lists the text fields.
 */
export function inIndonesian(body: unknown, keys: readonly string[]): unknown {
  if (body === null || typeof body !== 'object' || Array.isArray(body)) return body
  const entries = Object.entries(body)
  if (entries.some(([key]) => key === 'translations')) return body
  const text = entries.filter(([key]) => keys.includes(key))
  if (text.length === 0) return body
  return {
    ...Object.fromEntries(entries.filter(([key]) => !keys.includes(key))),
    translations: { id: Object.fromEntries(text) },
  }
}
