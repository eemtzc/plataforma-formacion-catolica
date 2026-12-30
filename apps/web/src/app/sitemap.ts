import type { MetadataRoute } from 'next'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { absolute } from '@/lib/site'

export const dynamic = 'force-dynamic'

/** Solo lo publicado: artículos, oraciones e iglesias. El glosario es una sola página con anclas. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const payload = await getPayload({ config: await config })
  const [articles, prayers, churches] = await Promise.all([
    payload.find({ collection: 'articles', where: { status: { equals: 'PUBLISHED' } }, locale: 'es', depth: 0, limit: 1000, pagination: false, overrideAccess: true }),
    payload.find({ collection: 'prayers', where: { published: { equals: true } }, depth: 0, limit: 1000, pagination: false, overrideAccess: true }),
    payload.find({ collection: 'churches', where: { published: { equals: true } }, depth: 0, limit: 1000, pagination: false, overrideAccess: true }),
  ])
  const fixed = ['/', '/formacion', '/oraciones', '/parroquias', '/glosario'].map((p) => ({ url: absolute(p) }))
  return [
    ...fixed,
    ...articles.docs.map((a) => ({ url: absolute(`/formacion/${a.slug}`), lastModified: a.updatedAt })),
    ...prayers.docs.map((p) => ({ url: absolute(`/oraciones/${p.slug}`), lastModified: p.updatedAt })),
    ...churches.docs.map((c) => ({ url: absolute(`/parroquias/${c.slug}`), lastModified: c.updatedAt })),
  ]
}
