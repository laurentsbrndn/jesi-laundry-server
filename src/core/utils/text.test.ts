import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { multiLine, removeControlChars, singleLine } from './text.js'

describe('removeControlChars', () => {
  it('replaces control characters with spaces, or drops them while keeping line breaks and tabs', () => {
    expect(removeControlChars('a\u0000b\u0007c', false)).toBe('a b c')
    expect(removeControlChars('a\nb\tc\u0000d', true)).toBe('a\nb\tcd')
  })
})

describe('singleLine', () => {
  it('collapses whitespace and line breaks, then checks the length', () => {
    const schema = singleLine(2, 10)

    expect(schema.parse('  Sari \n  Dewi ')).toBe('Sari Dewi')
    expect(schema.safeParse(' a ').success).toBe(false)
    expect(schema.safeParse('x'.repeat(11)).success).toBe(false)
  })

  it('shows its limits in the JSON Schema of the input, which is what the API docs render', () => {
    const jsonSchema = z.toJSONSchema(singleLine(2, 10), { io: 'input' })

    expect(jsonSchema).toMatchObject({ type: 'string', minLength: 2, maxLength: 10 })
  })
})

describe('multiLine', () => {
  it('keeps line breaks, normalizes CRLF, trims, and checks the length', () => {
    const schema = multiLine(1, 20)

    expect(schema.parse(' a\r\nb ')).toBe('a\nb')
    expect(schema.safeParse('  ').success).toBe(false)
    expect(schema.safeParse('x'.repeat(21)).success).toBe(false)
  })

  it('shows its limits in the JSON Schema of the input', () => {
    expect(z.toJSONSchema(multiLine(3, 50), { io: 'input' })).toMatchObject({
      type: 'string',
      minLength: 3,
      maxLength: 50,
    })
  })
})
