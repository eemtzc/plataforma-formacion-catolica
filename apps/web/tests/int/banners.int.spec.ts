// @vitest-environment node
import sharp from 'sharp'
import { getPayload, type Payload } from 'payload'
import config from '@/payload.config'
import { getActiveBanners } from '@/lib/banners'
import { describe, it, beforeAll, afterAll, expect } from 'vitest'

let payload: Payload
let mediaId: number
const bannerIds: number[] = []
const tag = `bn${Date.now()}`

async function mk(title: string, start: string, end: string, extra: Record<string, unknown> = {}) {
  const b = await payload.create({
    collection: 'banners',
    data: { title: `${tag} ${title}`, image: mediaId, startDate: `${start}T12:00:00.000Z`, endDate: `${end}T12:00:00.000Z`, ...extra } as any,
  })
  bannerIds.push(b.id)
  return b
}

const titles = async (today: string) => (await getActiveBanners(payload, today)).map((b) => b.title.replace(`${tag} `, ''))

beforeAll(async () => {
  payload = await getPayload({ config })
  const png = await sharp({ create: { width: 160, height: 90, channels: 3, background: '#142D4E' } }).png().toBuffer()
  const m = await payload.create({
    collection: 'media',
    data: { alt: 'Prueba', credit: 'Prueba interna', license: 'Solo pruebas' },
    file: { data: png, mimetype: 'image/png', name: `${tag}.png`, size: png.length },
  })
  mediaId = m.id
})

afterAll(async () => {
  for (const id of bannerIds) await payload.delete({ collection: 'banners', id }).catch(() => {})
  await payload.delete({ collection: 'media', id: mediaId }).catch(() => {})
})

describe('anuncios activos', () => {
  it('solo muestra los que están dentro de sus fechas, con inicio y fin inclusivos', async () => {
    await mk('A dentro', '2030-12-01', '2030-12-20', { order: 1 })
    await mk('B futuro', '2030-12-16', '2030-12-31', { order: 2 })
    await mk('C pasado', '2030-11-01', '2030-12-14', { order: 3 })
    await mk('D termina hoy', '2030-12-01', '2030-12-15', { order: 4 })
    await mk('E empieza hoy', '2030-12-15', '2030-12-30', { order: 5 })
    const t = await titles('2030-12-15')
    expect(t).toEqual(['A dentro', 'D termina hoy', 'E empieza hoy'])
    expect(await titles('2030-12-16')).toEqual(['A dentro', 'B futuro', 'E empieza hoy'])
  })

  it('no muestra los no publicados', async () => {
    await mk('F oculto', '2031-01-01', '2031-01-31', { order: 1, published: false })
    await mk('G visible', '2031-01-01', '2031-01-31', { order: 2 })
    expect(await titles('2031-01-10')).toEqual(['G visible'])
  })

  it('muestra como máximo 5, en el orden indicado', async () => {
    for (let i = 6; i >= 1; i--) await mk(`H${i}`, '2032-02-01', '2032-02-28', { order: i })
    const t = await titles('2032-02-10')
    expect(t).toEqual(['H1', 'H2', 'H3', 'H4', 'H5'])
  })

  it('el público (sin usuario) no ve anuncios fuera de fechas por el API', async () => {
    const res = await payload.find({ collection: 'banners', overrideAccess: false, where: { title: { contains: tag } }, limit: 100 })
    // Hoy real: ninguno de los anuncios de prueba (años 2030 a 2032) está activo.
    expect(res.docs).toHaveLength(0)
  })

  it('rechaza una fecha de retiro anterior a la de inicio', async () => {
    await expect(mk('I mal', '2033-03-10', '2033-03-01')).rejects.toThrow()
  })

  it('valida el enlace', async () => {
    await expect(mk('J enlace malo', '2033-03-01', '2033-03-10', { link: 'javascript:alert(1)' })).rejects.toThrow()
    const ok = await mk('K enlace bueno', '2033-03-01', '2033-03-10', { link: '/parroquias' })
    expect(ok.link).toBe('/parroquias')
  })
})
