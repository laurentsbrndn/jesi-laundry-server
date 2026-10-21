import { describe, expect, it } from 'vitest'
import { changePasswordBody, loginBody } from './auth.schema.js'

describe('login body', () => {
  it('lowercases the email and keeps the password untouched', () => {
    expect(loginBody.parse({ email: 'Owner@Example.ID', password: '  Sp aces  ' })).toEqual({
      email: 'owner@example.id',
      password: '  Sp aces  ',
    })
  })

  it('strips unknown keys', () => {
    expect(
      Object.keys(loginBody.parse({ email: 'a@example.id', password: 'x', role: 'OWNER' })),
    ).toEqual(['email', 'password'])
  })

  it.each([
    ['a missing email', { password: 'x' }],
    ['an invalid email', { email: 'nope', password: 'x' }],
    ['an empty password', { email: 'a@example.id', password: '' }],
    ['a password over 256 characters', { email: 'a@example.id', password: 'x'.repeat(257) }],
    ['a non-string password', { email: 'a@example.id', password: 123456 }],
  ])('rejects %s', (_case, body) => {
    expect(loginBody.safeParse(body).success).toBe(false)
  })
})

describe('change password body', () => {
  const valid = { currentPassword: 'old password 123', newPassword: 'new password 456' }

  it('accepts a new password of 12 to 128 characters', () => {
    expect(changePasswordBody.safeParse(valid).success).toBe(true)
    expect(changePasswordBody.safeParse({ ...valid, newPassword: 'a'.repeat(12) }).success).toBe(
      true,
    )
    expect(changePasswordBody.safeParse({ ...valid, newPassword: 'a'.repeat(128) }).success).toBe(
      true,
    )
  })

  it.each([
    ['shorter than 12 characters', 'a'.repeat(11)],
    ['longer than 128 characters', 'a'.repeat(129)],
    ['empty', ''],
  ])('rejects a new password that is %s', (_case, newPassword) => {
    const result = changePasswordBody.safeParse({ ...valid, newPassword })

    expect(result.success).toBe(false)
    expect(result.error?.issues[0]?.path).toEqual(['newPassword'])
  })

  it('imposes no composition rules', () => {
    expect(
      changePasswordBody.safeParse({ ...valid, newPassword: 'alllowercaseletters' }).success,
    ).toBe(true)
  })

  it('rejects a new password equal to the current one', () => {
    const result = changePasswordBody.safeParse({
      currentPassword: 'same password 123',
      newPassword: 'same password 123',
    })

    expect(result.success).toBe(false)
    expect(result.error?.issues[0]?.path).toEqual(['newPassword'])
  })

  it('requires the current password', () => {
    expect(changePasswordBody.safeParse({ newPassword: 'new password 456' }).success).toBe(false)
  })
})
