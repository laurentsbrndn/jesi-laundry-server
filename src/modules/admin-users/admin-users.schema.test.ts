import { describe, expect, it } from 'vitest'
import {
  adminUserParams,
  createAdminUserBody,
  listAdminUsersQuery,
  resetPasswordBody,
  updateAdminUserBody,
} from './admin-users.schema.js'

const validCreate = {
  email: 'Staff@Example.ID',
  name: '  Budi   Santoso ',
  password: 'a long enough password',
  role: 'EDITOR',
}

describe('create admin user body', () => {
  it('normalizes the email and name', () => {
    expect(createAdminUserBody.parse(validCreate)).toEqual({
      email: 'staff@example.id',
      name: 'Budi Santoso',
      password: 'a long enough password',
      role: 'EDITOR',
    })
  })

  it('strips unknown keys such as isActive or passwordHash', () => {
    const parsed = createAdminUserBody.parse({
      ...validCreate,
      isActive: false,
      passwordHash: 'x',
      id: 'y',
    })

    expect(Object.keys(parsed).sort()).toEqual(['email', 'name', 'password', 'role'])
  })

  it.each([
    ['a missing role', { role: undefined }],
    ['an unknown role', { role: 'SUPERUSER' }],
    ['an invalid email', { email: 'nope' }],
    ['a one-character name', { name: 'B' }],
    ['a password shorter than 12 characters', { password: 'short' }],
    ['a password longer than 128 characters', { password: 'x'.repeat(129) }],
  ])('rejects %s', (_case, override) => {
    expect(createAdminUserBody.safeParse({ ...validCreate, ...override }).success).toBe(false)
  })
})

describe('update admin user body', () => {
  it('accepts any single field', () => {
    for (const body of [
      { email: 'a@example.id' },
      { name: 'Budi' },
      { role: 'OWNER' },
      { isActive: false },
    ]) {
      expect(updateAdminUserBody.safeParse(body).success).toBe(true)
    }
  })

  it('requires at least one field', () => {
    expect(updateAdminUserBody.safeParse({}).success).toBe(false)
    expect(updateAdminUserBody.safeParse({ unknown: 1 }).success).toBe(false)
  })

  it('cannot change the password or other columns', () => {
    const parsed = updateAdminUserBody.parse({
      name: 'Budi',
      passwordHash: 'x',
      password: 'y',
      lastLoginAt: 'z',
    })

    expect(Object.keys(parsed)).toEqual(['name'])
  })

  it('requires a real boolean for isActive', () => {
    expect(updateAdminUserBody.safeParse({ isActive: 'false' }).success).toBe(false)
  })
})

describe('other admin user inputs', () => {
  it('validates the reset password body like a new password', () => {
    expect(resetPasswordBody.safeParse({ password: 'a long enough password' }).success).toBe(true)
    expect(resetPasswordBody.safeParse({ password: 'short' }).success).toBe(false)
    expect(resetPasswordBody.safeParse({}).success).toBe(false)
  })

  it('requires a UUID id', () => {
    expect(adminUserParams.safeParse({ id: '0192f3a4-5b6c-7d8e-9f01-23456789abcd' }).success).toBe(
      true,
    )
    expect(adminUserParams.safeParse({ id: '123' }).success).toBe(false)
  })

  it('parses the list query with pagination defaults and filters', () => {
    expect(listAdminUsersQuery.parse({ role: 'OWNER', isActive: 'true', q: ' budi ' })).toEqual({
      page: 1,
      pageSize: 20,
      role: 'OWNER',
      isActive: true,
      q: 'budi',
    })
    expect(listAdminUsersQuery.safeParse({ role: 'ROOT' }).success).toBe(false)
    expect(listAdminUsersQuery.safeParse({ pageSize: '101' }).success).toBe(false)
  })
})
