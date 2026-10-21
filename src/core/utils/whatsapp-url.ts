/** wa.me link for an E.164 number (stored as "+62..."); the greeting is URL-encoded. */
export function whatsappUrl(e164Number: string, greeting?: string | null): string {
  const digits = e164Number.replace(/\D/g, '')
  const base = `https://wa.me/${digits}`
  if (greeting === undefined || greeting === null || greeting.trim() === '') return base
  return `${base}?text=${encodeURIComponent(greeting)}`
}
