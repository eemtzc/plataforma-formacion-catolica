// @vitest-environment node
// Runs with TOTP enabled (see test:int:totp). Proves 2FA is enforced and public reads still work.
import { getPayload, type Payload } from 'payload'
import config from '@/payload.config'
import { describe, it, beforeAll, afterAll, expect } from 'vitest'

let payload: Payload
const userIds: string[] = []
const articleIds: string[] = []
const suffix = Date.now()

beforeAll(async () => {
  payload = await getPayload({ config })
})

afterAll(async () => {
  for (const id of articleIds) await payload.delete({ collection: 'articles', id }).catch(() => {})
  for (const id of userIds) await payload.delete({ collection: 'users', id }).catch(() => {})
})

describe('2FA enforcement (payload-totp, forceSetup)', () => {
  it('the plugin is active in this run', () => {
    expect(process.env.TOTP_DISABLED).not.toBe('true')
    expect(payload.collections['users'].config.fields.some((f) => 'name' in f && f.name === 'totpSecret')).toBe(true)
  })

  it('an admin who has not set up TOTP cannot write or read drafts through access control', async () => {
    const admin = await payload.create({
      collection: 'users',
      data: { email: `admin-${suffix}@totp.test`, password: 'spike-Test-1234!', role: 'admin' },
    })
    userIds.push(String(admin.id))

    await expect(
      payload.create({
        collection: 'articles',
        user: admin,
        overrideAccess: false,
        data: { title: 'x', slug: 'x', doctrinalClassification: 'DOCTRINE' },
      }),
    ).rejects.toMatchObject({ status: 403 })

    await expect(
      payload.find({ collection: 'articles', user: admin, overrideAccess: false }),
    ).rejects.toMatchObject({ status: 403 })
  })

  it('anonymous visitors still read PUBLISHED articles only', async () => {
    const draft = await payload.create({
      collection: 'articles',
      data: { title: 'Borrador', slug: `borrador-${suffix}`, doctrinalClassification: 'DOCTRINE' },
    })
    articleIds.push(String(draft.id))
    const res = await payload.find({ collection: 'articles', overrideAccess: false, where: { id: { equals: draft.id } } })
    expect(res.docs).toHaveLength(0)
  })
})
