import type { Payload, Where } from 'payload'
import type { Church } from '@/payload-types'
import { ZONES } from '@/collections/Churches'
import { canSeeDrafts } from './articles'

export type DirectoryFilters = { q?: string; tipo?: string; zona?: string; ciudad?: string }

const TYPES = ['CATHEDRAL', 'PARISH', 'MISSION', 'CHURCH']

/** Lista las iglesias con filtros. El público solo ve las publicadas; en desarrollo o con sesión del panel se ven todas. */
export async function listChurches(payload: Payload, f: DirectoryFilters): Promise<{ churches: Church[]; showsHidden: boolean }> {
  const all = await canSeeDrafts(payload)
  const and: Where[] = []
  if (!all) and.push({ published: { equals: true } })
  if (f.tipo && TYPES.includes(f.tipo)) and.push({ type: { equals: f.tipo } })
  if (f.zona && (ZONES as readonly string[]).includes(f.zona)) and.push({ zone: { equals: f.zona } })
  const ciudad = f.ciudad?.trim().slice(0, 80)
  if (ciudad) and.push({ city: { equals: ciudad } })
  const q = f.q?.trim().slice(0, 80)
  if (q) and.push({ or: [{ name: { contains: q } }, { city: { contains: q } }, { address: { contains: q } }] })
  const res = await payload.find({ collection: 'churches', where: and.length ? { and } : {}, sort: 'name', limit: 200, depth: 0, overrideAccess: true })
  return { churches: res.docs, showsHidden: all }
}

/** Ciudades distintas con iglesias visibles, para el filtro por ciudad. */
export async function listCities(payload: Payload): Promise<string[]> {
  const all = await canSeeDrafts(payload)
  const res = await payload.find({
    collection: 'churches',
    where: all ? {} : { published: { equals: true } },
    limit: 500,
    depth: 0,
    pagination: false,
    select: { city: true },
    overrideAccess: true,
  })
  const set = new Set(res.docs.map((c) => c.city?.trim()).filter((c): c is string => Boolean(c)))
  return [...set].sort((a, b) => a.localeCompare(b, 'es'))
}

export async function getChurchBySlug(payload: Payload, slug: string): Promise<Church | null> {
  const all = await canSeeDrafts(payload)
  const res = await payload.find({
    collection: 'churches',
    where: all ? { slug: { equals: slug } } : { and: [{ slug: { equals: slug } }, { published: { equals: true } }] },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  return res.docs[0] ?? null
}

/** Enlace "Cómo llegar" (esquema de direcciones de Google Maps). Sin dirección no hay enlace. */
export function directionsUrl(c: Pick<Church, 'address' | 'city' | 'postalCode'>): string | null {
  if (!c.address) return null
  const dest = [c.address, c.city, `TX ${c.postalCode ?? ''}`.trim()].filter(Boolean).join(', ')
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(dest)}`
}

/** El texto de horarios usa ' | ' entre bloques. */
export const scheduleLines = (t: string | null | undefined): string[] => (t ?? '').split(' | ').map((s) => s.trim()).filter(Boolean)

/** Teléfono para el enlace tel: (solo dígitos y +). */
export const telHref = (phone: string | null | undefined): string | null => {
  const d = (phone ?? '').replace(/[^\d+]/g, '')
  return d.length >= 10 ? `tel:${d}` : null
}
