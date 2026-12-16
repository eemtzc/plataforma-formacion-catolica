import type { Payload } from 'payload'
import type { Media, Prayer } from '@/payload-types'

export type PublicPrayer = Omit<Prayer, 'image'> & { image: Media | null }
const asPublic = (p: Prayer): PublicPrayer => ({ ...p, image: typeof p.image === 'object' ? p.image : null })

export async function listPrayers(payload: Payload, drafts: boolean): Promise<PublicPrayer[]> {
  const res = await payload.find({
    collection: 'prayers',
    where: drafts ? {} : { published: { equals: true } },
    sort: 'title',
    limit: 200,
    depth: 1,
    overrideAccess: true,
  })
  return res.docs.map(asPublic)
}

export async function getPrayerBySlug(payload: Payload, slug: string, drafts: boolean): Promise<PublicPrayer | null> {
  const res = await payload.find({
    collection: 'prayers',
    where: drafts ? { slug: { equals: slug } } : { and: [{ slug: { equals: slug } }, { published: { equals: true } }] },
    limit: 1,
    depth: 1,
    overrideAccess: true,
  })
  return res.docs[0] ? asPublic(res.docs[0]) : null
}
