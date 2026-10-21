import { describe, expect, it } from 'vitest'
import { URL_ALLOWLISTS, httpsUrl, isAllowedHttpsUrl } from './url.js'

describe('isAllowedHttpsUrl', () => {
  it.each([
    ['instagram', 'https://instagram.com/jesilaundry'],
    ['instagram', 'https://www.instagram.com/jesilaundry/'],
    ['instagram', 'https://m.instagram.com/jesilaundry'],
    ['tiktok', 'https://www.tiktok.com/@jesilaundry'],
    ['facebook', 'https://facebook.com/jesilaundry'],
    ['facebook', 'https://fb.com/jesilaundry'],
    ['facebook', 'https://fb.me/jesilaundry'],
    ['googleBusiness', 'https://g.page/jesi-laundry'],
    ['googleBusiness', 'https://business.google.com/n/123'],
    ['googleBusiness', 'https://maps.app.goo.gl/AbC123'],
    ['googleMaps', 'https://www.google.com/maps/place/Jesi+Laundry/@-6.2,106.8,17z'],
    ['googleMaps', 'https://maps.app.goo.gl/AbC123'],
    ['googleMaps', 'https://goo.gl/maps/AbC123'],
    ['googleMaps', 'https://maps.google.com/?q=-6.2,106.8'],
  ] as const)('accepts %s: %s', (kind, url) => {
    expect(isAllowedHttpsUrl(url, URL_ALLOWLISTS[kind])).toBe(true)
  })

  it.each([
    ['instagram', 'http://instagram.com/jesi', 'plain http'],
    ['instagram', 'javascript:alert(1)', 'a javascript: URL'],
    ['instagram', 'data:text/html,<script>alert(1)</script>', 'a data: URL'],
    ['instagram', 'https://instagram.com.evil.example/jesi', 'a look-alike host suffix'],
    ['instagram', 'https://evilinstagram.com/jesi', 'a look-alike host prefix'],
    ['instagram', 'https://evil.example/instagram.com', 'the host only in the path'],
    ['instagram', 'https://user:pass@instagram.com/jesi', 'embedded credentials'],
    ['instagram', 'https://tiktok.com/@jesi', 'another platform'],
    ['tiktok', 'https://instagram.com/jesi', 'another platform'],
    ['googleMaps', 'https://www.google.com/search?q=jesi', 'Google outside /maps'],
    ['googleMaps', 'https://goo.gl/abc', 'goo.gl outside /maps'],
    ['googleMaps', 'https://example.com/maps', 'a non-Google host'],
    ['instagram', 'instagram.com/jesi', 'a URL without a scheme'],
    ['instagram', '', 'an empty string'],
    ['instagram', 'https://', 'no host'],
  ] as const)('rejects %s: %s (%s)', (kind, url, _why) => {
    expect(isAllowedHttpsUrl(url, URL_ALLOWLISTS[kind])).toBe(false)
  })

  it('is case-insensitive for the host', () => {
    expect(isAllowedHttpsUrl('https://WWW.Instagram.COM/jesi', URL_ALLOWLISTS.instagram)).toBe(true)
  })
})

describe('httpsUrl schema', () => {
  const schema = httpsUrl(URL_ALLOWLISTS.instagram, 60)

  it('trims, accepts, and returns the URL', () => {
    expect(schema.parse('  https://instagram.com/jesi ')).toBe('https://instagram.com/jesi')
  })

  it('rejects over-long URLs and explains what is allowed', () => {
    expect(schema.safeParse(`https://instagram.com/${'a'.repeat(60)}`).success).toBe(false)
    const result = schema.safeParse('https://tiktok.com/@x')

    expect(result.error?.issues[0]?.message).toContain('instagram.com')
  })
})
