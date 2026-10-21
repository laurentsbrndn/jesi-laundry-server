import { describe, expect, it } from 'vitest'
import { whatsappUrl } from './whatsapp-url.js'

describe('whatsappUrl', () => {
  it('strips the plus and non-digits from the E.164 number', () => {
    expect(whatsappUrl('+62 812-0000-0000')).toBe('https://wa.me/6281200000000')
  })

  it('url-encodes the greeting', () => {
    expect(whatsappUrl('+6281200000000', 'Halo, saya mau tanya & pesan')).toBe(
      'https://wa.me/6281200000000?text=Halo%2C%20saya%20mau%20tanya%20%26%20pesan',
    )
  })

  it.each([undefined, null, '', '   '])('omits the text for greeting %j', (greeting) => {
    expect(whatsappUrl('+6281200000000', greeting)).toBe('https://wa.me/6281200000000')
  })
})
