import { headers as getHeaders } from 'next/headers.js'
import type { Payload } from 'payload'
import type { Article, Media } from '@/payload-types'

export type PublicArticle = Omit<Article, 'image'> & { image: Media | null }

/**
 * ¿Puede esta visita ver artículos que aún no están publicados?
 * Sí: en desarrollo, o si trae una sesión del panel. El público de producción solo ve PUBLISHED.
 */
export async function canSeeDrafts(payload: Payload): Promise<boolean> {
  if (process.env.NODE_ENV !== 'production') return true
  const { user } = await payload.auth({ headers: await getHeaders() })
  return Boolean(user)
}

const asPublic = (a: Article): PublicArticle => ({ ...a, image: typeof a.image === 'object' ? a.image : null })

export async function getArticleBySlug(payload: Payload, slug: string, drafts: boolean): Promise<PublicArticle | null> {
  const res = await payload.find({
    collection: 'articles',
    where: drafts ? { slug: { equals: slug } } : { and: [{ slug: { equals: slug } }, { status: { equals: 'PUBLISHED' } }] },
    locale: 'es',
    depth: 1,
    limit: 1,
    overrideAccess: true, // el filtro de estado ya va en `where`
  })
  return res.docs[0] ? asPublic(res.docs[0]) : null
}

export async function listArticles(payload: Payload, drafts: boolean): Promise<PublicArticle[]> {
  const res = await payload.find({
    collection: 'articles',
    where: drafts ? {} : { status: { equals: 'PUBLISHED' } },
    locale: 'es',
    depth: 1,
    limit: 100,
    sort: 'title',
    overrideAccess: true,
  })
  return res.docs.map(asPublic)
}
