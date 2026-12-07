// @vitest-environment node
import { getPayload, type Payload } from 'payload'
import config from '@/payload.config'
import { describe, it, beforeAll, afterAll, expect } from 'vitest'

let payload: Payload
const ids: { users: string[]; articles: string[] } = { users: [], articles: [] }
const suffix = Date.now()
let n = 0

async function mkUser(role: string) {
  const u = await payload.create({
    collection: 'users',
    data: { email: `${role}-${suffix}-${n++}@spike.test`, password: 'spike-Test-1234!', role },
  })
  ids.users.push(String(u.id))
  return u
}

beforeAll(async () => {
  payload = await getPayload({ config })
})

afterAll(async () => {
  for (const id of ids.articles) await payload.delete({ collection: 'articles', id }).catch(() => {})
  for (const id of ids.users) await payload.delete({ collection: 'users', id }).catch(() => {})
})

describe('editorial workflow (Payload spike)', () => {
  it('only reviewer/admin can APPROVE; author cannot', async () => {
    const author = await mkUser('author')
    const reviewer = await mkUser('reviewer')
    const a = await payload.create({
      collection: 'articles',
      user: author,
      overrideAccess: false,
      data: {
        title: 'Que es un dogma',
        slug: 'que-es-un-dogma',
        doctrinalClassification: 'DOCTRINE',
        status: 'PUBLISHED', // must be ignored on create
      },
    })
    ids.articles.push(String(a.id))
    expect(a.status).toBe('DRAFT')

    await payload.update({
      collection: 'articles', id: a.id, user: author, overrideAccess: false,
      data: { status: 'IN_REVIEW' },
    })
    await expect(
      payload.update({
        collection: 'articles', id: a.id, user: author, overrideAccess: false,
        data: { status: 'APPROVED' },
      }),
    ).rejects.toThrow(/cannot move/)

    const ok = await payload.update({
      collection: 'articles', id: a.id, user: reviewer, overrideAccess: false,
      data: { status: 'APPROVED', reviewer: reviewer.id },
    })
    expect(ok.status).toBe('APPROVED')
  })

  it('cannot publish AI-assisted content without a human reviewer', async () => {
    const admin = await mkUser('admin')
    const a = await payload.create({
      collection: 'articles', user: admin, overrideAccess: false,
      data: { title: 'X', slug: 'x', doctrinalClassification: 'DOGMA', aiAssisted: true },
    })
    ids.articles.push(String(a.id))
    await payload.update({ collection: 'articles', id: a.id, user: admin, overrideAccess: false, data: { status: 'IN_REVIEW' } })
    await payload.update({ collection: 'articles', id: a.id, user: admin, overrideAccess: false, data: { status: 'APPROVED' } })
    await expect(
      payload.update({ collection: 'articles', id: a.id, user: admin, overrideAccess: false, data: { status: 'PUBLISHED' } }),
    ).rejects.toThrow(/human reviewer/)
  })

  it('cannot skip APPROVED on the way to PUBLISHED', async () => {
    const admin = await mkUser('admin')
    const a = await payload.create({
      collection: 'articles', user: admin, overrideAccess: false,
      data: { title: 'Y', slug: 'y', doctrinalClassification: 'DOGMA', aiAssisted: false },
    })
    ids.articles.push(String(a.id))
    await expect(
      payload.update({ collection: 'articles', id: a.id, user: admin, overrideAccess: false, data: { status: 'PUBLISHED' } }),
    ).rejects.toThrow(/Only APPROVED/)
  })

  it('public (no user) only reads PUBLISHED', async () => {
    const res = await payload.find({
      collection: 'articles', overrideAccess: false, where: { slug: { equals: 'que-es-un-dogma' } },
    })
    expect(res.docs.length).toBe(0)
  })

  it('keeps every version, can compare and restore without losing history', async () => {
    const admin = await mkUser('admin')
    const a = await payload.create({
      collection: 'articles', user: admin, overrideAccess: false,
      data: { title: 'V1', slug: 'v', doctrinalClassification: 'DOCTRINE', aiAssisted: false },
    })
    ids.articles.push(String(a.id))
    await payload.update({ collection: 'articles', id: a.id, user: admin, overrideAccess: false, data: { title: 'V2' } })
    await payload.update({ collection: 'articles', id: a.id, user: admin, overrideAccess: false, data: { title: 'V3' } })
    const before = await payload.findVersions({ collection: 'articles', where: { parent: { equals: a.id } }, sort: 'createdAt' })
    expect(before.totalDocs).toBeGreaterThanOrEqual(3)
    const v1 = before.docs[0]
    expect(v1.version.title).toBe('V1')
    await payload.restoreVersion({ collection: 'articles', id: v1.id })
    const now = await payload.findByID({ collection: 'articles', id: a.id })
    expect(now.title).toBe('V1')
    const after = await payload.findVersions({ collection: 'articles', where: { parent: { equals: a.id } } })
    expect(after.totalDocs).toBeGreaterThan(before.totalDocs) // restore adds a version, never deletes
  })

  // Skipped: English is off until Spanish is done (2026-12-07). Re-enable together with the `en` locale.
  it.skip('stores ES and EN independently (bilingual, no silent fallback)', async () => {
    const admin = await mkUser('admin')
    const a = await payload.create({
      collection: 'articles', user: admin, overrideAccess: false, locale: 'es',
      data: { title: 'Hola', slug: 'hola', doctrinalClassification: 'DOCTRINE', aiAssisted: false },
    })
    ids.articles.push(String(a.id))
    await payload.update({ collection: 'articles', id: a.id, locale: 'en', user: admin, overrideAccess: false, data: { title: 'Hello', slug: 'hello' } })
    const es = await payload.findByID({ collection: 'articles', id: a.id, locale: 'es' })
    const en = await payload.findByID({ collection: 'articles', id: a.id, locale: 'en' })
    expect(es.title).toBe('Hola')
    expect(en.title).toBe('Hello')
  })
})
