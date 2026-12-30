import { getPayload } from 'payload'
import config from '@/payload.config'

export const dynamic = 'force-dynamic'

/** Páginas que el service worker guarda de antemano para usarse sin conexión: solo oraciones publicadas. */
export async function GET() {
  const payload = await getPayload({ config: await config })
  const res = await payload.find({ collection: 'prayers', where: { published: { equals: true } }, limit: 500, depth: 0, overrideAccess: true })
  return Response.json(res.docs.map((p) => `/oraciones/${p.slug}`), { headers: { 'Cache-Control': 'no-store' } })
}
