// @vitest-environment node
import { describe, it, expect } from 'vitest'
import { BORRADOR } from '../../scripts/borrador/data'
import { parseChurch, parseLine } from '../../scripts/borrador/dsl'
import { daysText, fromSheetRow, parseDays, parseFrequency, parseKind, parseTime, rowKey, SheetError, timeText, toSheetCells } from '@/lib/horarios'

const raw = (o: Partial<Record<string, unknown>> = {}) => ({ church: 'X', kind: 'Misa', days: 'Dom', frequency: 'Todos', start: '08:00', end: '', language: 'Español', precept: 'Sí', byAppointment: '', note: '', review: '', ...o }) as any

describe('lectura de celdas de la hoja', () => {
  it('días: listas, rangos, nombres completos y acentos', () => {
    expect(parseDays('Lun,Mie,Vie')).toEqual(['MON', 'WED', 'FRI'])
    expect(parseDays('Lun-Vie')).toEqual(['MON', 'TUE', 'WED', 'THU', 'FRI'])
    expect(parseDays('Miércoles y Sábado')).toEqual(['WED', 'SAT'])
    expect(parseDays('Sab-Lun')).toEqual(['SUN', 'MON', 'SAT']) // da la vuelta a la semana
    expect(parseDays('')).toEqual([])
    expect(() => parseDays('Lun,Xyz')).toThrow(SheetError)
  })
  it('horas: 24 h, am/pm, números y fechas de Excel', () => {
    expect(parseTime('17:00')).toBe('17:00')
    expect(parseTime('5:30 pm')).toBe('17:30')
    expect(parseTime('8am')).toBe('08:00')
    expect(parseTime('12 pm')).toBe('12:00')
    expect(parseTime('12 am')).toBe('00:00')
    expect(parseTime(0.75)).toBe('18:00') // 6 pm como número de Excel
    expect(parseTime(new Date(Date.UTC(1899, 11, 30, 8, 15)))).toBe('08:15')
    expect(parseTime('')).toBeUndefined()
    expect(() => parseTime('25:00')).toThrow(SheetError)
    expect(() => parseTime('mediodía')).toThrow(SheetError)
  })
  it('frecuencia: variantes de 1.º, último y vacío', () => {
    expect(parseFrequency('1.º')).toBe('FIRST')
    expect(parseFrequency('1º')).toBe('FIRST')
    expect(parseFrequency('Último')).toBe('LAST')
    expect(parseFrequency('')).toBe('ALL')
    expect(parseFrequency('Todos')).toBe('ALL')
    expect(() => parseFrequency('quincenal')).toThrow(SheetError)
  })
})

describe('validación de una fila', () => {
  it('acepta una fila correcta', () => {
    expect(fromSheetRow(raw())).toMatchObject({ kind: 'MASS', days: ['SUN'], startTime: '08:00', language: 'ES', precept: true })
  })
  it.each([
    ['hora de fin sin inicio', { start: '', end: '09:00' }],
    ['fin antes del inicio', { start: '09:00', end: '08:00' }],
    ['idioma en una confesión', { kind: 'Confesión', precept: '' }],
    ['precepto en una confesión', { kind: 'Confesión', language: '' }],
    ['fila vacía', { days: '', start: '', language: '', precept: '' }],
    ['tipo desconocido', { kind: 'Fiesta' }],
  ])('rechaza: %s', (_n, o) => {
    expect(() => fromSheetRow(raw(o))).toThrow(SheetError)
  })
})

describe('mini-lenguaje del borrador', () => {
  it('expande horas, idiomas por hora y precepto automático en domingo', () => {
    const rows = parseLine('X', 'M Dom 8a/es,10:30a/en,12p L=bi')
    expect(rows.map((r) => [r.row.startTime, r.row.language, r.row.precept])).toEqual([
      ['08:00', 'ES', true],
      ['10:30', 'EN', true],
      ['12:00', 'BI', true],
    ])
  })
  it('rangos, frecuencia, cita y notas', () => {
    const [r] = parseLine('X', 'A Vie 5p-6p f=U cita n:"Último viernes" r:"duda"')
    expect(r.row).toMatchObject({ kind: 'ADORATION', days: ['FRI'], startTime: '17:00', endTime: '18:00', frequency: 'LAST', byAppointment: true, note: 'Último viernes' })
    expect(r.review).toBe('duda')
  })
  it('sábado solo es de precepto si se pide', () => {
    expect(parseLine('X', 'M Sab 5p')[0].row.precept).toBe(false)
    expect(parseLine('X', 'M Sab 5p pre')[0].row.precept).toBe(true)
  })
  it('rechaza horas, días u opciones mal escritos', () => {
    expect(() => parseLine('X', 'M Dom 25a')).toThrow()
    expect(() => parseLine('X', 'M Xxx 8a')).toThrow()
    expect(() => parseLine('X', 'M Dom 8a raro')).toThrow()
  })
})

describe('el borrador completo de las 72 iglesias', () => {
  const all = Object.entries(BORRADOR).flatMap(([name, block]) => (block === null ? [] : parseChurch(name, block)))

  it('cubre 72 iglesias, 13 de ellas sin horarios', () => {
    expect(Object.keys(BORRADOR)).toHaveLength(72)
    expect(Object.values(BORRADOR).filter((b) => b === null)).toHaveLength(13)
  })
  it('cada fila se puede escribir en la hoja y volver a leer idéntica (ida y vuelta)', () => {
    for (const { church, row } of all) {
      const c = toSheetCells(row)
      const back = fromSheetRow({ church, kind: c.kind, days: c.days, frequency: c.frequency, start: c.start, end: c.end, language: c.language, precept: c.precept, byAppointment: c.byAppointment, note: c.note, review: '' })
      expect(rowKey(back), `${church}: ${JSON.stringify(row)}`).toBe(rowKey(row))
    }
  })
  it('el precepto solo aparece en misas, y las misas de domingo siempre lo llevan', () => {
    for (const { row } of all) {
      if (row.precept) expect(row.kind).toBe('MASS')
      if (row.kind === 'MASS' && row.days.includes('SUN')) expect(row.precept).toBe(true)
    }
  })
  it('ninguna misa trae idioma fuera de la lista y ninguna otra fila trae idioma', () => {
    for (const { row } of all) if (row.kind !== 'MASS') expect(row.language).toBeUndefined()
  })
})

describe('texto para el público', () => {
  it('días', () => {
    expect(daysText({ days: ['MON', 'TUE', 'WED', 'THU', 'FRI'], frequency: 'ALL' })).toBe('de lunes a viernes')
    expect(daysText({ days: ['TUE', 'THU'], frequency: 'ALL' })).toBe('martes y jueves')
    expect(daysText({ days: ['FRI'], frequency: 'LAST' })).toBe('el último viernes del mes')
    expect(daysText({ days: ['SUN'], frequency: 'ALL' })).toBe('domingo')
    expect(daysText({ days: ['SUN', 'MON', 'SAT'], frequency: 'ALL' })).toBe('domingo, lunes y sábado')
  })
  it('horas', () => {
    expect(timeText('17:00')).toBe('5:00 p. m.')
    expect(timeText('08:15')).toBe('8:15 a. m.')
    expect(timeText('12:00')).toBe('12:00 p. m. (mediodía)')
    expect(timeText('00:30')).toBe('12:30 a. m.')
    expect(timeText(undefined)).toBe('')
  })
})

import { groupSchedules, type ScheduleRow } from '@/lib/horarios'

const mk = (o: Partial<ScheduleRow>): ScheduleRow => ({ kind: 'MASS', days: ['SUN'], frequency: 'ALL', precept: false, byAppointment: false, ...o })

describe('agrupar horarios para mostrarlos', () => {
  it('junta las horas del mismo día en una línea, ordenadas, con su idioma', () => {
    const g = groupSchedules([mk({ startTime: '12:00', language: 'EN', precept: true }), mk({ startTime: '08:00', language: 'ES', precept: true }), mk({ startTime: '10:30', language: 'EN', precept: true })])
    expect(g).toHaveLength(1)
    expect(g[0].days).toBe('domingo')
    expect(g[0].times.map((t) => [t.time, t.language])).toEqual([['8:00 a. m.', 'ES'], ['10:30 a. m.', 'EN'], ['12:00 p. m. (mediodía)', 'EN']])
  })
  it('separa por días, frecuencia y nota; domingo primero', () => {
    const g = groupSchedules([
      mk({ days: ['MON', 'TUE', 'WED', 'THU', 'FRI'], startTime: '07:00' }),
      mk({ days: ['SUN'], startTime: '09:00' }),
      mk({ days: ['SAT'], startTime: '17:00' }),
      mk({ days: ['SUN'], startTime: '08:00', frequency: 'FIRST', note: 'Misión' }),
    ])
    expect(g.map((x) => x.days)).toEqual(['domingo', 'el 1.er domingo del mes', 'de lunes a viernes', 'sábado'])
  })
  it('rango de horas y avisos sin día', () => {
    const g = groupSchedules([
      { ...mk({ kind: 'CONFESSION', days: ['SAT'], startTime: '16:00', endTime: '17:00' }) },
      mk({ kind: 'MASS', days: [], note: 'Días de precepto: según se anuncie' }),
    ])
    expect(g[0].times[0].time).toBe('4:00 – 5:00 p. m.')
    const notice = g.find((x) => !x.days)!
    expect(notice.note).toBe('Días de precepto: según se anuncie')
    expect(notice.times).toEqual([])
  })
})

describe('hora santa es un tipo aparte de adoración', () => {
  it('H en el borrador y "Hora santa" en la hoja dan HOLY_HOUR; Adoración sigue siendo ADORATION', () => {
    const [h] = parseLine('X', 'H Jue 6p-7p')
    expect(h.row.kind).toBe('HOLY_HOUR')
    expect(parseKind('Hora santa')).toBe('HOLY_HOUR')
    expect(parseKind('Adoración')).toBe('ADORATION')
    expect(parseKind('Adoración eucarística')).toBe('ADORATION')
    expect(parseKind('Exposición')).toBe('ADORATION')
  })
})
