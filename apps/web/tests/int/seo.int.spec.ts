import { describe, it, expect } from 'vitest'
import { absolute, pageMeta, snippet } from '@/lib/site'

describe('SEO', () => {
  it('recorta descripciones sin cortar palabras ni dejar marcas de Markdown', () => {
    expect(snippet('**Hola** _mundo_')).toBe('Hola mundo')
    expect(snippet('')).toBeUndefined()
    const long = 'palabra '.repeat(50)
    const s = snippet(long, 100)!
    expect(s.length).toBeLessThanOrEqual(101)
    expect(s.endsWith('…')).toBe(true)
    expect(s).not.toMatch(/palab…$/)
  })
  it('arma título, canónica y noindex', () => {
    const m = pageMeta('Oraciones', 'Descripción', '/oraciones')
    expect(m.title).toBe('Oraciones · Hagamos Oración')
    expect(m.alternates?.canonical).toBe('/oraciones')
    expect(m.robots).toBeUndefined()
    expect(pageMeta('X', 'Y', '/x', { noindex: true }).robots).toEqual({ index: false, follow: false })
  })
  it('las direcciones absolutas parten de la dirección del sitio', () => {
    expect(absolute('/glosario')).toMatch(/^https?:\/\/[^/]+\/glosario$/)
  })
})
