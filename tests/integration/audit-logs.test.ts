import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import type { PrismaClient } from '../../src/generated/prisma/client.js'
import { collectKeys } from '../helpers/app.js'
import { createAdmin, createAdminTestApp, createSessionRow } from '../helpers/admin.js'
import { createTestPrisma, hasTestDatabase, resetDatabase } from '../helpers/db.js'

interface LogBody {
  id: string
  action: string
  entityType: string
  entityId: string | null
  createdAt: string
  adminUser: { id: string; name: string; email: string } | null
}

describe.skipIf(!hasTestDatabase)('GET /admin/audit-logs (Neon test branch)', () => {
  let prisma: PrismaClient

  beforeAll(() => {
    prisma = createTestPrisma()
  })
  beforeEach(async () => {
    await resetDatabase(prisma)
  })
  afterAll(async () => {
    await prisma.$disconnect()
  })

  async function setup() {
    const owner = await createAdmin(prisma, { role: 'OWNER', name: 'Owner' })
    const editor = await createAdmin(prisma, { role: 'EDITOR', name: 'Editor' })
    const ownerSession = await createSessionRow(prisma, owner.id)
    const editorSession = await createSessionRow(prisma, editor.id)
    const { app } = createAdminTestApp()
    const day = (n: number) => new Date(Date.UTC(2026, 9, n, 3, 0, 0))
    await prisma.auditLog.createMany({
      data: [
        {
          adminUserId: owner.id,
          action: 'CREATE',
          entityType: 'faq',
          entityId: 'f1',
          createdAt: day(1),
          ipHash: 'a'.repeat(64),
        },
        {
          adminUserId: editor.id,
          action: 'UPDATE',
          entityType: 'faq',
          entityId: 'f1',
          createdAt: day(2),
          ipHash: 'b'.repeat(64),
        },
        {
          adminUserId: editor.id,
          action: 'DELETE',
          entityType: 'service',
          entityId: 's1',
          createdAt: day(3),
        },
        { adminUserId: null, action: 'LOGIN', entityType: 'admin_session', createdAt: day(4) },
      ],
    })
    const list = (query = '', cookie = ownerSession.cookie) =>
      request(app).get(`/api/v1/admin/audit-logs${query}`).set('Cookie', cookie)
    return { owner, editor, editorCookie: editorSession.cookie, list }
  }

  it('lists newest first with the acting admin, and never exposes ipHash', async () => {
    const { list } = await setup()

    const res = await list()

    expect(res.status).toBe(200)
    expect(res.headers['cache-control']).toBe('no-store')
    const body = res.body as { data: LogBody[]; meta: unknown }
    expect(body.data.map((log) => log.action)).toEqual(['LOGIN', 'DELETE', 'UPDATE', 'CREATE'])
    expect(body.data[0]?.adminUser).toBeNull()
    expect(body.data[3]?.adminUser).toMatchObject({ name: 'Owner' })
    expect(body.meta).toEqual({ page: 1, pageSize: 20, total: 4, totalPages: 1 })
    expect(collectKeys(res.body).has('ipHash')).toBe(false)
    expect(JSON.stringify(res.body)).not.toContain('a'.repeat(64))
  })

  it('filters by entity type, by admin, and by date range', async () => {
    const { list, editor } = await setup()
    const actions = (res: { body: unknown }) =>
      (res.body as { data: LogBody[] }).data.map((log) => log.action)

    expect(actions(await list('?entityType=faq'))).toEqual(['UPDATE', 'CREATE'])
    expect(actions(await list(`?adminUserId=${editor.id}`))).toEqual(['DELETE', 'UPDATE'])
    expect(actions(await list('?from=2026-10-02T00:00:00Z&to=2026-10-03T23:59:59Z'))).toEqual([
      'DELETE',
      'UPDATE',
    ])
    expect(actions(await list(`?entityType=faq&adminUserId=${editor.id}`))).toEqual(['UPDATE'])
    expect(actions(await list('?entityType=nothing'))).toEqual([])
  })

  it('paginates', async () => {
    const { list } = await setup()

    const res = await list('?pageSize=3&page=2')

    expect((res.body as { data: LogBody[] }).data.map((log) => log.action)).toEqual(['CREATE'])
    expect((res.body as { meta: unknown }).meta).toEqual({
      page: 2,
      pageSize: 3,
      total: 4,
      totalPages: 2,
    })
  })

  it.each([
    'pageSize=101',
    'page=0',
    'adminUserId=abc',
    'from=yesterday',
    'from=2026-11-01T00:00:00Z&to=2026-10-01T00:00:00Z',
  ])('rejects the query %s', async (query) => {
    const { list } = await setup()

    expect((await list(`?${query}`)).status).toBe(400)
  })

  it('is OWNER only: EDITOR gets 403, anonymous gets 401', async () => {
    const { list, editorCookie } = await setup()

    const editor = await list('', editorCookie)
    const anonymous = await request(createAdminTestApp().app).get('/api/v1/admin/audit-logs')

    expect(editor.status).toBe(403)
    expect(anonymous.status).toBe(401)
  })
})
