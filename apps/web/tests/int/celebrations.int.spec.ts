// @vitest-environment node
import { getPayload, type Payload } from 'payload'
import config from '@/payload.config'
import { celebrationsOn, isSunday } from '@/lib/celebrations'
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
    expect(await t('2031-03-04')).toEqual([])
  })
  it('exige fuente y rechaza mes o día fuera de rango', async () => {
    await expect(payload.create({ collection: 'celebrations', data: { title: 'X', rank: 'MEMORIAL', month: 3, day: 3 } as any })).rejects.toThrow()
    await expect(payload.create({ collection: 'celebrations', data: { title: 'X', rank: 'MEMORIAL', month: 13, day: 3, source: 's' } as any })).rejects.toThrow()
  })
})
