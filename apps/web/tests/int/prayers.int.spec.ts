// @vitest-environment node
import { getPayload, type Payload } from 'payload'
import config from '@/payload.config'
import { describe, it, beforeAll, afterAll, expect } from 'vitest'

let payload: Payload
const ids: (number | string)[] = []

beforeAll(async () => {
  payload = await getPayload({ config: await config })
})
afterAll(async () => {
  for (const id of ids) await payload.delete({ collection: 'prayers', id, overrideAccess: true })
})

describe('oraciones', () => {
  it('genera la dirección desde el título y solo el público ve las publicadas', async () => {
    const hidden = await payload.create({ collection: 'prayers', data: { title: 'Oración de prueba oculta', body: 'Texto', source: 'Prueba', published: false } })
    const shown = await payload.create({ collection: 'prayers', data: { title: 'Oración de prueba visible', body: 'Texto', source: 'Prueba', published: true } })
    ids.push(hidden.id, shown.id)
    expect(shown.slug).toBe('oracion-de-prueba-visible')

    const pub = await payload.find({ collection: 'prayers', overrideAccess: false, where: { slug: { in: [hidden.slug, shown.slug] } } })
    expect(pub.docs.map((d) => d.slug)).toEqual(['oracion-de-prueba-visible'])
  })
  it('exige fuente y rechaza enlaces sin http', async () => {
    await expect(payload.create({ collection: 'prayers', data: { title: 'X', body: 'Y' } as any })).rejects.toThrow()
    await expect(payload.create({ collection: 'prayers', data: { title: 'X', body: 'Y', source: 'Z', sourceUrl: 'ejemplo.com' } })).rejects.toThrow()
  })
})
