// @vitest-environment node
import { getPayload, type Payload } from 'payload'
import config from '@/payload.config'
import { describe, it, beforeAll, afterAll, expect } from 'vitest'
import { groupByLetter, letterOf } from '@/lib/glossary'
import { GET as health } from '@/app/health/route'

let payload: Payload
const ids: (number | string)[] = []

beforeAll(async () => {
  payload = await getPayload({ config: await config })
})
afterAll(async () => {
  for (const id of ids) await payload.delete({ collection: 'glossary', id, overrideAccess: true })
})

describe('glosario', () => {
  it('genera la dirección desde el término y solo el público ve los publicados', async () => {
    const hidden = await payload.create({ collection: 'glossary', data: { term: 'Término de prueba oculto', definition: 'Definición', source: 'Prueba', published: false } })
    const shown = await payload.create({ collection: 'glossary', data: { term: 'Término de prueba visible', definition: 'Definición', source: 'Prueba', published: true } })
    ids.push(hidden.id, shown.id)
    expect(shown.slug).toBe('termino-de-prueba-visible')

    const pub = await payload.find({ collection: 'glossary', overrideAccess: false, where: { slug: { in: [hidden.slug, shown.slug] } } })
    expect(pub.docs.map((d) => d.slug)).toEqual(['termino-de-prueba-visible'])
  })
  it('exige definición y fuente, y rechaza enlaces sin http', async () => {
    await expect(payload.create({ collection: 'glossary', data: { term: 'X', source: 'Z' } as any })).rejects.toThrow()
    await expect(payload.create({ collection: 'glossary', data: { term: 'X', definition: 'Y' } as any })).rejects.toThrow()
    await expect(payload.create({ collection: 'glossary', data: { term: 'X', definition: 'Y', source: 'Z', sourceUrl: 'ejemplo.com' } })).rejects.toThrow()
  })
  it('agrupa por letra sin acentos y en orden', () => {
    expect(letterOf('Ángelus')).toBe('A')
    expect(letterOf('Ñandú')).toBe('N')
    expect(letterOf('1 Corintios')).toBe('#')
    const g = groupByLetter([{ term: 'Solemnidad' }, { term: 'Ángelus' }, { term: 'Advenimiento' }, { term: 'Misa' }] as any)
    expect(g.map((x) => x.letter)).toEqual(['A', 'M', 'S'])
    expect(g[0].terms.map((t) => t.term)).toEqual(['Advenimiento', 'Ángelus'])
  })
})

describe('/health', () => {
  it('responde ok con la base de datos funcionando y sin exponer datos internos', async () => {
    const res = await health()
    expect(res.status).toBe(200)
    expect(res.headers.get('cache-control')).toBe('no-store')
    const body = await res.json()
    expect(body.status).toBe('ok')
    expect(body.db).toBe('ok')
    expect(Object.keys(body).sort()).toEqual(['db', 'status', 'time'])
  })
})
