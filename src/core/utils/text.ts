import { z } from 'zod'

/** Drops control characters; line breaks and tabs survive only when `keepLineBreaks` is set. */
export function removeControlChars(value: string, keepLineBreaks: boolean): string {
  let result = ''
  for (const char of value) {
    const code = char.codePointAt(0) ?? 0
    const isControl = code < 32 || code === 127
    if (!isControl || (keepLineBreaks && (code === 10 || code === 9))) result += char
    else if (!keepLineBreaks) result += ' '
  }
  return result
}

/** Single-line text: control characters become spaces, whitespace collapses, then length is checked. */
export const singleLine = (min: number, max: number) =>
  z
    .string()
    .transform((value) => removeControlChars(value, false).replace(/\s+/g, ' ').trim())
    .pipe(z.string().min(min).max(max))
    // JSON Schema cannot see through the transform, so the limits are repeated for the API docs.
    .meta({ minLength: min, maxLength: max })

/** Free text keeps its line breaks; other control characters are removed. */
export const multiLine = (min: number, max: number) =>
  z
    .string()
    .transform((value) => removeControlChars(value.replaceAll('\r\n', '\n'), true).trim())
    .pipe(z.string().min(min).max(max))
    .meta({ minLength: min, maxLength: max })
