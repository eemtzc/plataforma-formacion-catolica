import type { Payload } from 'payload'
import type { Prayer } from '@/payload-types'

export async function listPrayers(payload: Payload, drafts: boolean): Promise<Prayer[]> {
  const res = await payload.find({
    collection: 'prayers',
    where: drafts ? {} : { published: { equals: true } },
    sort: 'title',
    limit: 200,
    depth: 0,
    overrideAccess: true,
  })
  return res.docs
}

export async function getPrayerBySlug(payload: Payload, slug: string, drafts: boolean): Promise<Prayer | null> {
  const res = await payload.find({
    collection: 'prayers',
    where: drafts ? { slug: { equals: slug } } : { and: [{ slug: { equals: slug } }, { published: { equals: true } }] },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  return res.docs[0] ?? null
}
