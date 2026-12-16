/**
 * Horarios estructurados: traducción entre la hoja de Excel (lo que Eduardo edita) y el panel.
 * Funciones puras, sin acceso a la base de datos.
 */
import { DAYS, DAY_LABELS, FREQUENCIES, LANGUAGES, SCHEDULE_KINDS } from '@/collections/Churches'
import { norm } from './churchImport'

export type Kind = (typeof SCHEDULE_KINDS)[number]
export type Day = (typeof DAYS)[number]
export type Frequency = (typeof FREQUENCIES)[number]
export type Language = (typeof LANGUAGES)[number]

export interface ScheduleRow {
  kind: Kind
  days: Day[]
  frequency: Frequency
  startTime?: string // 'HH:mm'
  endTime?: string
  language?: Language
  precept: boolean
  byAppointment: boolean
  note?: string
}

// ---------- Valores en español de la hoja ----------

export const KIND_SHEET: Record<Kind, string> = { MASS: 'Misa', CONFESSION: 'Confesión', ADORATION: 'Adoración Eucarística', HOLY_HOUR: 'Hora Santa', OTHER: 'Otro' }
export const DAY_SHEET: Record<Day, string> = { SUN: 'Dom', MON: 'Lun', TUE: 'Mar', WED: 'Mie', THU: 'Jue', FRI: 'Vie', SAT: 'Sab' }
export const FREQ_SHEET: Record<Frequency, string> = { ALL: 'Todos', FIRST: '1.º', SECOND: '2.º', THIRD: '3.º', FOURTH: '4.º', LAST: 'Último' }
export const LANG_SHEET: Record<Language, string> = { ES: 'Español', EN: 'Inglés', BI: 'Bilingüe', LA: 'Latín', OTHER: 'Otro' }

const KIND_IN: Record<string, Kind> = {
  misa: 'MASS', misas: 'MASS',
  confesion: 'CONFESSION', confesiones: 'CONFESSION', reconciliacion: 'CONFESSION',
  adoracion: 'ADORATION', 'adoracion eucaristica': 'ADORATION', exposicion: 'ADORATION',
  'hora santa': 'HOLY_HOUR', 'horas santas': 'HOLY_HOUR',
  otro: 'OTHER', otros: 'OTHER',
}
const DAY_IN: Record<string, Day> = {
  dom: 'SUN', domingo: 'SUN', domingos: 'SUN',
  lun: 'MON', lunes: 'MON',
  mar: 'TUE', martes: 'TUE',
  mie: 'WED', miercoles: 'WED',
  jue: 'THU', jueves: 'THU',
  vie: 'FRI', viernes: 'FRI',
  sab: 'SAT', sabado: 'SAT', sabados: 'SAT',
}
const FREQ_IN: Record<string, Frequency> = {
  todos: 'ALL', todas: 'ALL', '': 'ALL', 'todos los': 'ALL',
  '1': 'FIRST', '1.o': 'FIRST', '1o': 'FIRST', primero: 'FIRST', primer: 'FIRST', '1.er': 'FIRST', '1er': 'FIRST',
  '2': 'SECOND', '2.o': 'SECOND', '2o': 'SECOND', segundo: 'SECOND',
  '3': 'THIRD', '3.o': 'THIRD', '3o': 'THIRD', tercero: 'THIRD', tercer: 'THIRD', '3.er': 'THIRD', '3er': 'THIRD',
  '4': 'FOURTH', '4.o': 'FOURTH', '4o': 'FOURTH', cuarto: 'FOURTH',
  ultimo: 'LAST', ultima: 'LAST',
}
const LANG_IN: Record<string, Language> = {
  espanol: 'ES', es: 'ES', spanish: 'ES',
  ingles: 'EN', en: 'EN', english: 'EN',
  bilingue: 'BI', bi: 'BI', bilingual: 'BI',
  latin: 'LA', la: 'LA',
  otro: 'OTHER', ot: 'OTHER',
}

/** Quita acentos, puntos finales y mayúsculas; "1.º" y "1º" quedan como "1.o" / "1o". */
const key = (s: string) => norm(s).replace(/[º°]/g, 'o').replace(/\.$/, '')

export class SheetError extends Error {}

export function parseKind(v: string): Kind {
  const k = KIND_IN[key(v)]
  if (!k) throw new SheetError(`Tipo "${v}" no reconocido (usa Misa, Confesión, Adoración Eucarística, Hora Santa u Otro)`)
  return k
}

/** "Lun,Mie,Vie", "Lun-Vie", "Mar y Jue", "Sábado". Vacío = sin día (aviso). */
export function parseDays(v: string): Day[] {
  const text = key(v)
  if (!text) return []
  const out = new Set<Day>()
  const tokens = text.split(/[,;]|\sy\s|\se\s|\s+/).map((t) => t.trim()).filter(Boolean)
  for (const t of tokens) {
    const range = /^([a-z]+)-([a-z]+)$/.exec(t)
    if (range) {
      const a = DAY_IN[range[1]], b = DAY_IN[range[2]]
      if (!a || !b) throw new SheetError(`Días "${v}": no entiendo el rango "${t}"`)
      let i = DAYS.indexOf(a)
      const end = DAYS.indexOf(b)
      for (let n = 0; n < 7; n++) {
        out.add(DAYS[i])
        if (i === end) break
        i = (i + 1) % 7
      }
    } else {
      const d = DAY_IN[t]
      if (!d) throw new SheetError(`Día "${t}" no reconocido (usa Dom, Lun, Mar, Mie, Jue, Vie, Sab)`)
      out.add(d)
    }
  }
  return DAYS.filter((d) => out.has(d))
}

export function parseFrequency(v: string): Frequency {
  const f = FREQ_IN[key(v)]
  if (!f) throw new SheetError(`Frecuencia "${v}" no reconocida (usa Todos, 1.º, 2.º, 3.º, 4.º o Último)`)
  return f
}

export function parseLanguage(v: string): Language | undefined {
  const k = key(v)
  if (!k || k === '-' || k === '—') return undefined
  const l = LANG_IN[k]
  if (!l) throw new SheetError(`Idioma "${v}" no reconocido (usa Español, Inglés, Bilingüe, Latín u Otro)`)
  return l
}

export const parseBool = (v: string): boolean => ['si', 's', 'x', '1', 'true', 'yes', 'y'].includes(key(v))

/** Acepta '17:00', '5:30 pm', '8am', '08:30', un número de Excel (fracción del día) o un Date. Devuelve 'HH:mm'. */
export function parseTime(v: unknown): string | undefined {
  if (v === null || v === undefined || v === '') return undefined
  if (v instanceof Date) return `${String(v.getUTCHours()).padStart(2, '0')}:${String(v.getUTCMinutes()).padStart(2, '0')}`
  if (typeof v === 'number') {
    const mins = Math.round((v % 1) * 24 * 60)
    return `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`
  }
  const s = String(v).trim().toLowerCase().replace(/\./g, '')
  if (!s) return undefined
  const m = /^(\d{1,2})(?::(\d{2}))?\s*(a|p|am|pm)?$/.exec(s)
  if (!m) throw new SheetError(`Hora "${v}" no reconocida (usa 17:00 o 5:00 pm)`)
  let h = Number(m[1])
  const min = Number(m[2] ?? '0')
  const ap = m[3]
  if (ap) {
    if (h < 1 || h > 12) throw new SheetError(`Hora "${v}" no válida`)
    h = ap.startsWith('p') ? (h === 12 ? 12 : h + 12) : h === 12 ? 0 : h
  }
  if (h > 23 || min > 59) throw new SheetError(`Hora "${v}" no válida`)
  return `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`
}

// ---------- Fila de la hoja <-> fila del panel ----------

export interface SheetRowRaw {
  church: string
  kind: string
  days: string
  frequency: string
  start: unknown
  end: unknown
  language: string
  precept: string
  byAppointment: string
  note: string
  review: string
}

export function fromSheetRow(r: SheetRowRaw): ScheduleRow {
  const row: ScheduleRow = {
    kind: parseKind(r.kind),
    days: parseDays(r.days),
    frequency: parseFrequency(r.frequency),
    startTime: parseTime(r.start),
    endTime: parseTime(r.end),
    language: parseLanguage(r.language),
    precept: parseBool(r.precept),
    byAppointment: parseBool(r.byAppointment),
    note: r.note.trim() || undefined,
  }
  if (row.endTime && !row.startTime) throw new SheetError('Tiene hora de fin pero no de inicio')
  if (row.startTime && row.endTime && row.endTime <= row.startTime) throw new SheetError(`La hora de fin (${row.endTime}) debe ser posterior a la de inicio (${row.startTime})`)
  if (row.language && row.kind !== 'MASS') throw new SheetError('El idioma solo aplica a misas')
  if (row.precept && row.kind !== 'MASS') throw new SheetError('"Precepto" solo aplica a misas')
  if (!row.days.length && !row.startTime && !row.note) throw new SheetError('La fila está vacía: pon al menos días, hora o una nota')
  return row
}

export function toSheetCells(row: ScheduleRow) {
  return {
    kind: KIND_SHEET[row.kind],
    days: row.days.map((d) => DAY_SHEET[d]).join(','),
    frequency: FREQ_SHEET[row.frequency],
    start: row.startTime ?? '',
    end: row.endTime ?? '',
    language: row.language ? LANG_SHEET[row.language] : '',
    precept: row.precept ? 'Sí' : '',
    byAppointment: row.byAppointment ? 'Sí' : '',
    note: row.note ?? '',
  }
}

/** Forma que Payload espera para guardar. */
export function toPayloadRow(row: ScheduleRow) {
  return {
    kind: row.kind,
    days: row.days,
    frequency: row.frequency,
    startTime: row.startTime ?? null,
    endTime: row.endTime ?? null,
    language: row.language ?? null,
    precept: row.precept,
    byAppointment: row.byAppointment,
    note: row.note ?? null,
  }
}

/** Clave canónica de un horario, para comparar sin importar el orden de los campos. */
export const rowKey = (r: ScheduleRow) => JSON.stringify([r.kind, r.days, r.frequency, r.startTime ?? '', r.endTime ?? '', r.language ?? '', r.precept, r.byAppointment, r.note ?? ''])

// ---------- Presentación pública ----------

const FREQ_TEXT: Record<Frequency, string> = { ALL: '', FIRST: 'el 1.er', SECOND: 'el 2.º', THIRD: 'el 3.er', FOURTH: 'el 4.º', LAST: 'el último' }

export function daysText(row: Pick<ScheduleRow, 'days' | 'frequency'>): string {
  if (!row.days.length) return ''
  const names = row.days.map((d) => DAY_LABELS[d].toLowerCase())
  let list: string
  if (row.days.length === 7) list = 'todos los días'
  else if (row.frequency !== 'ALL') list = `${FREQ_TEXT[row.frequency]} ${names.join(' y ')} del mes`
  else {
    // Rango contiguo lunes-viernes, etc.
    const idx = row.days.map((d) => DAYS.indexOf(d))
    const contiguous = idx.length >= 3 && idx.every((v, i) => i === 0 || v === idx[i - 1] + 1)
    list = contiguous ? `de ${names[0]} a ${names[names.length - 1]}` : names.length > 1 ? `${names.slice(0, -1).join(', ')} y ${names[names.length - 1]}` : names[0]
  }
  return list
}

/** '17:00' -> '5:00 p. m.' */
export function timeText(t?: string | null): string {
  if (!t) return ''
  const [h, m] = t.split(':').map(Number)
  const suffix = h >= 12 ? 'p. m.' : 'a. m.'
  const h12 = h % 12 === 0 ? 12 : h % 12
  if (h === 12 && m === 0) return '12:00 p. m. (mediodía)'
  return `${h12}:${String(m).padStart(2, '0')} ${suffix}`
}

// ---------- Agrupar para mostrar ----------

export interface ShownTime {
  time: string // '5:00 p. m.' o '5:00 – 6:00 p. m.'
  language?: Language
  precept: boolean
}
export interface ShownGroup {
  days: string // 'domingo', 'de lunes a viernes', 'el último viernes del mes', '' (aviso)
  note?: string
  byAppointment: boolean
  times: ShownTime[]
}

const hm = (t: string) => t.split(':').map(Number).reduce((h, m) => h * 60 + m)
export function rangeText(start?: string, end?: string): string {
  if (!start) return ''
  if (!end) return timeText(start)
  const a = timeText(start), b = timeText(end)
  // 5:00 – 6:00 p. m. cuando ambos son de la misma mitad del día
  return a.endsWith(b.slice(-6)) && !a.includes('mediodía') ? `${a.replace(/ [ap]\. m\.$/, '')} – ${b}` : `${a} – ${b}`
}

/** Junta las filas con los mismos días, frecuencia, nota y cita en una sola línea con varias horas. */
export function groupSchedules(rows: ScheduleRow[]): ShownGroup[] {
  const groups = new Map<string, { first: number; g: ShownGroup; starts: number[] }>()
  for (const r of rows) {
    const days = daysText(r)
    const k = [r.days.join(','), r.frequency, r.note ?? '', r.byAppointment].join('|')
    let entry = groups.get(k)
    if (!entry) {
      entry = { first: r.days.length ? DAYS.indexOf(r.days[0]) : 99, g: { days, note: r.note, byAppointment: r.byAppointment, times: [] }, starts: [] }
      groups.set(k, entry)
    }
    if (r.startTime) {
      entry.g.times.push({ time: rangeText(r.startTime, r.endTime), language: r.language, precept: r.precept })
      entry.starts.push(hm(r.startTime))
    }
  }
  return [...groups.values()]
    .map((e) => {
      const order = e.g.times.map((_, i) => i).sort((a, b) => e.starts[a] - e.starts[b])
      return { ...e, g: { ...e.g, times: order.map((i) => e.g.times[i]) } }
    })
    .sort((a, b) => a.first - b.first)
    .map((e) => e.g)
}
