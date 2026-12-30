// @vitest-environment node
import { getPayload, type Payload } from 'payload'
import config from '@/payload.config'
import { applyPrecedence, celebrationsOn, effectivePrecept, isSunday } from '@/lib/celebrations'
import { describe, it, beforeAll, afterAll, expect } from 'vitest'

let payload: Payload
const ids: (number | string)[] = []
beforeAll(async () => {
  payload = await getPayload({ config: await config })
})
afterAll(async () => {
  for (const id of ids) await payload.delete({ collection: 'celebrations', id, overrideAccess: true })
})

describe('celebraciones del día', () => {
  it('los domingos se detectan solos', () => {
    expect(isSunday('2026-12-27')).toBe(true)
    expect(isSunday('2026-12-29')).toBe(false)
  })
  it('devuelve las publicadas de esa fecha: cada año o solo el año indicado', async () => {
    const mk = async (data: Record<string, unknown>) => {
      const d = await payload.create({ collection: 'celebrations', data: { rank: 'MEMORIAL', source: 'prueba', ...data } as any })
      ids.push(d.id)
      return d
    }
    await mk({ title: 'Prueba cada año', month: 3, day: 3, published: true })
    await mk({ title: 'Prueba solo 2031', month: 3, day: 3, year: 2031, published: true })
    await mk({ title: 'Prueba oculta', month: 3, day: 3, published: false })
    const t = async (date: string) => (await celebrationsOn(payload, date)).map((c) => c.title).sort()
    expect(await t('2030-03-03')).toEqual(['Prueba cada año'])
    expect(await t('2031-03-03')).toEqual(['Prueba cada año', 'Prueba solo 2031'])
    expect(await t('2031-03-05')).toEqual([])
  })
  it('exige fuente y rechaza mes o día fuera de rango', async () => {
    await expect(payload.create({ collection: 'celebrations', data: { title: 'X', rank: 'MEMORIAL', month: 3, day: 3 } as any })).rejects.toThrow()
    await expect(payload.create({ collection: 'celebrations', data: { title: 'X', rank: 'MEMORIAL', month: 13, day: 3, source: 's' } as any })).rejects.toThrow()
  })
})

describe('precepto y precedencia', () => {
  const base = { id: 1, updatedAt: '', createdAt: '', month: 1, day: 1, source: 's', published: true } as any
  it('1 de enero, 15 de agosto y 1 de noviembre no son de precepto en sábado o lunes', () => {
    const c = { ...base, precept: true, preceptDispensed: true }
    expect(effectivePrecept(c, '2027-01-01')).toBe(true) // viernes
    expect(effectivePrecept(c, '2028-01-01')).toBe(false) // sábado
    expect(effectivePrecept(c, '2029-01-01')).toBe(false) // lunes
    expect(effectivePrecept({ ...c, preceptDispensed: false }, '2028-01-01')).toBe(true)
  })
  it('en domingos de Adviento solo quedan las fechas calculadas; en Tiempo Ordinario, solemnidades y fiestas del Señor', () => {
    const feast = { ...base, rank: 'FEAST', title: 'Nuestra Señora de Guadalupe' }
    const memorial = { ...base, rank: 'MEMORIAL', title: 'San Fulano' }
    const lord = { ...base, rank: 'FEAST', title: 'La Presentación del Señor' }
    expect(applyPrecedence('2027-12-12', [feast], 'ADVENT')).toEqual([])
    expect(applyPrecedence('2027-02-07', [memorial, lord], 'ORDINARY')).toEqual([lord])
    expect(applyPrecedence('2027-02-09', [memorial], 'ORDINARY')).toEqual([memorial])
    expect(applyPrecedence('2027-03-26', [feast], 'TRIDUUM')).toEqual([])
  })
})
