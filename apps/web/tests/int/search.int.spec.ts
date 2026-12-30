import { describe, it, expect } from 'vitest'
import { normalize, searchDocs, tokens, type Doc } from '@/lib/search'

const docs: Doc[] = [
  { kind: 'prayer', title: 'Ángelus', url: '/oraciones/angelus', body: 'El ángel del Señor anunció a María.' },
  { kind: 'prayer', title: 'Padre Nuestro', url: '/oraciones/padre-nuestro', body: 'Padre nuestro, que estás en el cielo.' },
  { kind: 'article', title: 'La oración en familia', url: '/formacion/oracion-familia', summary: 'Cómo rezar juntos cada día.', body: 'Rezar en casa une a la familia.' },
  { kind: 'church', title: 'Catedral de San Patricio', url: '/parroquias/san-patricio', extra: 'El Paso 1118 N Mesa' },
  { kind: 'church', title: 'Nuestra Señora de la Paz', url: '/parroquias/la-paz', extra: 'Socorro' },
]

describe('búsqueda global', () => {
  it('ignora acentos y mayúsculas', () => {
    expect(normalize('Ángelus, ¡Oración!')).toBe('angelus oracion')
    expect(searchDocs(docs, 'angelus')[0].title).toBe('Ángelus')
    expect(searchDocs(docs, 'ORACIÓN').map((h) => h.title)).toContain('La oración en familia')
  })
  it('plural y singular se encuentran', () => {
    expect(tokens('oraciones')).toEqual(['oracion'])
    expect(searchDocs(docs, 'oraciones').length).toBeGreaterThan(0)
  })
  it('todas las palabras deben aparecer', () => {
    expect(searchDocs(docs, 'padre nuestro').map((h) => h.title)).toEqual(['Padre Nuestro'])
    expect(searchDocs(docs, 'padre zzz')).toEqual([])
  })
  it('el título pesa más que el cuerpo', () => {
    const r = searchDocs(docs, 'familia')
    expect(r[0].title).toBe('La oración en familia')
    const r2 = searchDocs(docs, 'senor')
    expect(r2.map((h) => h.title)).toEqual(expect.arrayContaining(['Ángelus', 'Nuestra Señora de la Paz'].filter((t) => t.includes('Señor') || t === 'Ángelus')))
  })
  it('busca iglesias por ciudad', () => {
    expect(searchDocs(docs, 'socorro')[0].url).toBe('/parroquias/la-paz')
  })
  it('consulta vacía o de una letra no devuelve nada', () => {
    expect(searchDocs(docs, '')).toEqual([])
    expect(searchDocs(docs, 'a')).toEqual([])
  })
})
