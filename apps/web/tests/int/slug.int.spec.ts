// @vitest-environment node
import { getPayload, type Payload } from 'payload'
import config from '@/payload.config'
import { slugifyEs } from '@/collections/Articles'
import { describe, it, beforeAll, afterAll, expect } from 'vitest'

let payload: Payload
const ids: string[] = []
const tag = `t${Date.now()}`

beforeAll(async () => {
  payload = await getPayload({ config })
})
afterAll(async () => {
  for (const id of ids) await payload.delete({ collection: 'articles', id }).catch(() => {})
})

describe('slugifyEs', () => {
  it('turns accents, ñ and punctuation into a clean URL', () => {
    expect(slugifyEs('¿Qué es un dogma?')).toBe('que-es-un-dogma')
    expect(slugifyEs('La Inmaculada Concepción de María')).toBe('la-inmaculada-concepcion-de-maria')
    expect(slugifyEs('  Ñandú -- 3 días  ')).toBe('nandu-3-dias')
  })
  it('returns undefined for empty or non-text input', () => {
    expect(slugifyEs('???')).toBeUndefined()
    expect(slugifyEs(undefined)).toBeUndefined()
  })
})

describe('slug generation on save', () => {
  it('is generated from the title when none is given', async () => {
    const a = await payload.create({
      collection: 'articles',
      data: { title: `¿Qué es la gracia? ${tag}`, doctrinalClassification: 'DOCTRINE' } as any,
    })
    ids.push(String(a.id))
    expect(a.slug).toBe(`que-es-la-gracia-${tag}`)
  })

  it('keeps a hand-written slug when automatic generation is turned off', async () => {
    const a = await payload.create({
      collection: 'articles',
      data: { title: `Otro título ${tag}`, slug: `mi-direccion-${tag}`, generateSlug: false, doctrinalClassification: 'DOCTRINE' } as any,
    })
    ids.push(String(a.id))
    expect(a.slug).toBe(`mi-direccion-${tag}`)
  })
})

describe('Catechism official link', () => {
  const base = (officialUrl: string) => ({
    title: `CIC ${tag}-${officialUrl.length}`,
    doctrinalClassification: 'DOCTRINE',
    catechismRefs: [{ from: 490, to: 493, officialUrl }],
  })

  it('accepts a full http(s) link', async () => {
    const a = await payload.create({ collection: 'articles', data: base('https://example.org/cic/490') as any })
    ids.push(String(a.id))
    expect(a.catechismRefs?.[0]?.officialUrl).toBe('https://example.org/cic/490')
  })

  it('rejects text that is not a link, including javascript: URLs', async () => {
    await expect(payload.create({ collection: 'articles', data: base('no es un enlace') as any })).rejects.toThrow()
    await expect(payload.create({ collection: 'articles', data: base('javascript:alert(1)') as any })).rejects.toThrow()
  })
})
