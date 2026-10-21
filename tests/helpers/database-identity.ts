/** Normalised "host/database" so pooled and direct URLs of the same Neon database compare equal. */
export function databaseIdentity(connectionString: string): string {
  const url = new URL(connectionString)
  return `${url.hostname.replace('-pooler', '')}${url.pathname}`
}
