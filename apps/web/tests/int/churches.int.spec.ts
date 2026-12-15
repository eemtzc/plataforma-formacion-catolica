// @vitest-environment node
import { getPayload, type Payload } from 'payload'
import config from '@/payload.config'
import { cleanCell, cleanSchedule, mapChurchRow, normalizePhone, norm } from '@/lib/churchImport'
import { describe, it, beforeAll, afterAll, expect } from 'vitest'

describe('limpieza de celdas del Excel', () => {
  it('N/D, vacío y guiones significan "sin dato"', () => {
    for (const v of ['N/D', 'n/d', ' ', '', '-', '—', 'N/A', null, undefined]) expect(cleanCell(v)).toBeUndefined()
    expect(cleanCell('  1415   N. Dakota Street ')).toBe('1415 N. Dakota Street')
  })
  it('normaliza el teléfono y deja igual lo que no reconoce', () => {
    expect(normalizePhone('(915)533-3427')).toBe('(915) 533-3427')
    expect(normalizePhone('915-533-3427')).toBe('(915) 533-3427')
    expect(normalizePhone('llamar a la oficina')).toBe('llamar a la oficina')
  })
  it('el texto de horarios conserva los bloques " | " y limpia espacios', () => {
    expect(cleanSchedule('Sunday  |  8:00am   | | Daily Mass')).toBe('Sunday | 8:00am | Daily Mass')
    expect(cleanSchedule('   ')).toBeUndefined()
  })
  it('norm ignora acentos y mayúsculas', () => {
    expect(norm('  Misión   SAN José ')).toBe('mision san jose')
  })
})

describe('mapeo de una fila', () => {
  const base = { Nombre: 'St. Patrick Cathedral', Tipo: 'Catedral', Zona: 'El Paso y condado', Ciudad: 'El Paso', 'Dirección': '1118 N Mesa St', 'Código postal': '79902', 'Teléfono': '(915)533-4451', 'Párroco / administrador': 'N/D', 'Horarios de misa': 'Daily Mass: 7:00am' }
  it('convierte tipo y zona a valores internos y quita N/D', () => {
    const m = mapChurchRow(base, 'fuente')!
    expect(m.data).toMatchObject({ name: 'St. Patrick Cathedral', type: 'CATHEDRAL', zone: 'EL_PASO', phone: '(915) 533-4451', source: 'fuente' })
    expect(m.data.pastor).toBeUndefined()
    expect(m.warnings).toEqual([])
  })
  it('reconoce Misión con acento y avisa si el tipo o la zona son desconocidos', () => {
    expect(mapChurchRow({ ...base, Tipo: 'Misión' }, 's')!.data.type).toBe('MISSION')
    const w = mapChurchRow({ ...base, Tipo: 'Capilla', Zona: 'Marte' }, 's')!
    expect(w.warnings.join(' ')).toMatch(/Tipo desconocido/)
    expect(w.warnings.join(' ')).toMatch(/Zona desconocida/)
    expect(w.data.type).toBe('PARISH')
  })
  it('acepta CP con extensión y avisa de formatos raros', () => {
    expect(mapChurchRow({ ...base, 'Código postal': '79902-3702' }, 's')!.warnings).toEqual([])
    expect(mapChurchRow({ ...base, 'Código postal': '79 / 838' }, 's')!.warnings.join(' ')).toMatch(/Código postal/)
  })
  it('una fila sin nombre se ignora', () => {
    expect(mapChurchRow({ ...base, Nombre: ' ' }, 's')).toBeNull()
  })
})

describe('colección Iglesias', () => {
  let payload: Payload
  const ids: number[] = []
  const tag = `ch${Date.now()}`
  beforeAll(async () => {
    payload = await getPayload({ config })
  })
  afterAll(async () => {
    for (const id of ids) await payload.delete({ collection: 'churches', id }).catch(() => {})
  })

  it('genera la dirección web desde el nombre, sin acentos', async () => {
    const c = await payload.create({ collection: 'churches', data: { name: `Nuestra Señora de Guadalupe ${tag}`, type: 'PARISH' } as any })
    ids.push(c.id)
    expect(c.slug).toBe(`nuestra-senora-de-guadalupe-${tag}`)
  })

  it('el público solo ve las publicadas', async () => {
    const a = await payload.create({ collection: 'churches', data: { name: `Visible ${tag}`, type: 'PARISH', published: true } as any })
    const b = await payload.create({ collection: 'churches', data: { name: `Oculta ${tag}`, type: 'PARISH', published: false } as any })
    ids.push(a.id, b.id)
    const res = await payload.find({ collection: 'churches', overrideAccess: false, where: { name: { contains: tag } }, limit: 50 })
    const names = res.docs.map((d) => d.name)
    expect(names).toContain(`Visible ${tag}`)
    expect(names).not.toContain(`Oculta ${tag}`)
  })

  it('valida el sitio web', async () => {
    await expect(payload.create({ collection: 'churches', data: { name: `Mal ${tag}`, type: 'PARISH', website: 'javascript:alert(1)' } as any })).rejects.toThrow()
  })

  it('no permite dos iglesias con la misma dirección web', async () => {
    const x = await payload.create({ collection: 'churches', data: { name: `Repetida ${tag}`, type: 'MISSION' } as any })
    ids.push(x.id)
    await expect(payload.create({ collection: 'churches', data: { name: `Repetida ${tag}`, type: 'MISSION' } as any })).rejects.toThrow()
  })
})
