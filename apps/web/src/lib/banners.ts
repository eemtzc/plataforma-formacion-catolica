import type { Payload } from 'payload'
import { activeBannerWhere, MAX_ACTIVE_BANNERS } from '@/collections/Banners'
import type { Banner, Media } from '@/payload-types'

export type ActiveBanner = Omit<Banner, 'image'> & { image: Media }

/** Anuncios que el carrusel debe mostrar hoy (`today` = AAAA-MM-DD en hora de El Paso), en orden y con tope de 5. */
export async function getActiveBanners(payload: Payload, today: string): Promise<ActiveBanner[]> {
  const res = await payload.find({
    collection: 'banners',
    where: activeBannerWhere(today),
    sort: ['order', 'startDate'],
    limit: MAX_ACTIVE_BANNERS,
    depth: 1,
    overrideAccess: true, // el filtro de fechas y publicación ya va en `where`
  })
  return res.docs.filter((b): b is ActiveBanner => typeof b.image === 'object' && b.image !== null)
}
