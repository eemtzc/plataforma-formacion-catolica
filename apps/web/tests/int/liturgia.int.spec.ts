// @vitest-environment node
import { describe, it, expect } from 'vitest'
import {
  adventStart,
  dayInfo,
  easter,
  liturgicalYearOf,
  seasonsOfYear,
  sundayCycle,
  todayInElPaso,
} from '@/lib/liturgia'

describe('fechas clave', () => {
  it('Pascua: valores conocidos', () => {
    expect(easter(2024)).toBe('2024-03-31')
    expect(easter(2025)).toBe('2025-04-20')
    expect(easter(2026)).toBe('2026-04-05')
    expect(easter(2027)).toBe('2027-03-28')
  })
  it('primer domingo de Adviento', () => {
    expect(adventStart(2025)).toBe('2025-11-30')
    expect(adventStart(2026)).toBe('2026-11-29')
  })
  it('ciclo dominical: Adviento 2025 = A, 2026 = B, 2027 = C', () => {
    expect(sundayCycle(2025)).toBe('A')
    expect(sundayCycle(2026)).toBe('B')
    expect(sundayCycle(2027)).toBe('C')
    expect(sundayCycle(2024)).toBe('C')
  })
  it('el año litúrgico cambia en el primer domingo de Adviento', () => {
    expect(liturgicalYearOf('2026-11-28')).toBe(2025)
    expect(liturgicalYearOf('2026-11-29')).toBe(2026)
  })
})

describe('Adviento 2026 (el caso de hoy)', () => {
  it('domingo 13 de diciembre: Gaudete, rosa, semana 3', () => {
    const d = dayInfo('2026-12-13')
    expect(d.season).toBe('ADVENT')
    expect(d.week).toBe(3)
    expect(d.color).toBe('ROSE')
    expect(d.special).toContain('Gaudete')
  })
  it('martes 15 de diciembre: vuelve el morado, semana 3, ciclo B', () => {
    const d = dayInfo('2026-12-15')
    expect(d.color).toBe('PURPLE')
    expect(d.week).toBe(3)
    expect(d.title).toBe('Martes de la 3.ª semana de Adviento')
    expect(d.sundayCycle).toBe('B')
    expect(d.ferialCycle).toBe('I') // año litúrgico 2026-27: sus ferias ordinarias caen en 2027 (impar)
    expect(d.ferialApplies).toBe(false) // el ciclo ferial rige el Tiempo Ordinario
  })
  it('4.º domingo: morado; 1.º y 2.º también', () => {
    expect(dayInfo('2026-12-20').color).toBe('PURPLE')
    expect(dayInfo('2026-11-29').color).toBe('PURPLE')
    expect(dayInfo('2026-12-06').color).toBe('PURPLE')
  })
  it('Adviento 2025 es ciclo A', () => {
    expect(dayInfo('2025-12-15').sundayCycle).toBe('A')
  })
})

describe('otros tiempos', () => {
  it('Navidad y Bautismo del Señor (regla del calendario general)', () => {
    expect(dayInfo('2026-12-25')).toMatchObject({ season: 'CHRISTMAS', color: 'WHITE', special: 'Natividad del Señor' })
    expect(dayInfo('2027-01-10')).toMatchObject({ season: 'CHRISTMAS', special: 'Bautismo del Señor' })
    expect(dayInfo('2027-01-11')).toMatchObject({ season: 'ORDINARY', week: 1, color: 'GREEN' })
  })
  it('Cuaresma: Ceniza, Laetare rosa, Domingo de Ramos rojo', () => {
    expect(dayInfo('2026-02-18')).toMatchObject({ season: 'LENT', special: 'Miércoles de Ceniza', color: 'PURPLE' })
    expect(dayInfo('2026-03-15')).toMatchObject({ season: 'LENT', color: 'ROSE', week: 4 })
    expect(dayInfo('2026-03-29')).toMatchObject({ season: 'LENT', color: 'RED' })
  })
  it('Triduo y Pascua', () => {
    expect(dayInfo('2026-04-02')).toMatchObject({ season: 'TRIDUUM', special: 'Jueves Santo', color: 'WHITE' })
    expect(dayInfo('2026-04-03')).toMatchObject({ season: 'TRIDUUM', color: 'RED' })
    expect(dayInfo('2026-04-04')).toMatchObject({ season: 'TRIDUUM', color: null })
    expect(dayInfo('2026-04-05')).toMatchObject({ season: 'EASTER', color: 'WHITE', week: 1 })
    expect(dayInfo('2026-05-24')).toMatchObject({ season: 'EASTER', color: 'RED', special: 'Domingo de Pentecostés' })
  })
  it('Tiempo Ordinario: numeración de semanas', () => {
    expect(dayInfo('2026-02-15').special).toBe('Domingo 6 del Tiempo Ordinario')
    expect(dayInfo('2025-06-09')).toMatchObject({ season: 'ORDINARY', week: 10, color: 'GREEN' })
    expect(dayInfo('2026-05-31')).toMatchObject({ special: 'Santísima Trinidad', color: 'WHITE' })
    expect(dayInfo('2026-11-22')).toMatchObject({ week: 34, color: 'WHITE' })
  })
  it('ferial I/II: por año litúrgico (año civil en que termina) y solo aplica en Tiempo Ordinario', () => {
    expect(dayInfo('2027-02-01')).toMatchObject({ ferialCycle: 'I', ferialApplies: true })
    expect(dayInfo('2026-02-02')).toMatchObject({ ferialCycle: 'II', ferialApplies: true })
    expect(dayInfo('2026-11-20')).toMatchObject({ ferialCycle: 'II', ferialApplies: true }) // ferias de noviembre 2026
    expect(dayInfo('2026-11-30')).toMatchObject({ ferialCycle: 'I', ferialApplies: false }) // ya Adviento 2026
  })
})

describe('tiempos del año litúrgico 2026-2027', () => {
  it('límites de cada tiempo', () => {
    const s = seasonsOfYear(2026).map((x) => [x.label, x.start, x.end])
    expect(s).toEqual([
      ['Adviento', '2026-11-29', '2026-12-24'],
      ['Navidad', '2026-12-25', '2027-01-10'],
      ['Tiempo Ordinario', '2027-01-11', '2027-02-09'],
      ['Cuaresma', '2027-02-10', '2027-03-24'],
      ['Triduo Pascual', '2027-03-25', '2027-03-27'],
      ['Pascua', '2027-03-28', '2027-05-16'],
      ['Tiempo Ordinario', '2027-05-17', '2027-11-27'],
    ])
  })
})

describe('propiedades en muchos años (2020 a 2040)', () => {
  it('los tiempos no dejan huecos ni se traslapan, y cubren todo el año', () => {
    for (let y = 2020; y <= 2040; y++) {
      const spans = seasonsOfYear(y)
      for (let i = 1; i < spans.length; i++) {
        const prevEnd = new Date(spans[i - 1].end + 'T00:00:00Z').getTime()
        const start = new Date(spans[i].start + 'T00:00:00Z').getTime()
        expect(start - prevEnd).toBe(86_400_000)
      }
      expect(spans[0].start).toBe(adventStart(y))
      expect(spans.at(-1)!.end).toBe(new Date(new Date(adventStart(y + 1) + 'T00:00:00Z').getTime() - 86_400_000).toISOString().slice(0, 10))
    }
  })

  it('cada día se puede calcular; el rosa solo sale 2 domingos al año; las semanas son válidas', () => {
    const start = new Date('2024-12-01T00:00:00Z').getTime()
    const rose: string[] = []
    for (let i = 0; i < 365 * 6; i++) {
      const date = new Date(start + i * 86_400_000).toISOString().slice(0, 10)
      const d = dayInfo(date)
      if (d.color === 'ROSE') {
        rose.push(date)
        expect(d.isSunday).toBe(true)
      }
      if (d.season === 'ORDINARY') expect(d.week).toBeGreaterThanOrEqual(1)
      if (d.season === 'ORDINARY') expect(d.week).toBeLessThanOrEqual(34)
      expect(d.title.length).toBeGreaterThan(0)
    }
    expect(rose).toHaveLength(12) // 6 años x (Gaudete + Laetare)
  })
})

describe('entradas inválidas y zona horaria', () => {
  it('rechaza fechas mal escritas o inexistentes', () => {
    expect(() => dayInfo('foo')).toThrow()
    expect(() => dayInfo('2026-02-30')).toThrow()
    expect(() => dayInfo('15/12/2026')).toThrow()
  })
  it('"hoy" se calcula en hora de El Paso, no en UTC', () => {
    // 05:00 UTC del 16 de diciembre = 22:00 del 15 en El Paso (MST, UTC-7)
    expect(todayInElPaso(new Date('2026-12-16T05:00:00Z'))).toBe('2026-12-15')
    expect(todayInElPaso(new Date('2026-12-16T08:00:00Z'))).toBe('2026-12-16')
  })
})
