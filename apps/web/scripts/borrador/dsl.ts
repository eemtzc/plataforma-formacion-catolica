/**
 * Mini-lenguaje para escribir el BORRADOR de horarios a mano (una línea por horario).
 *
 *   <TIPO> <días> <horas> [opciones]
 *
 *   TIPO    M = misa · C = confesión · A = adoración · H = hora santa · O = otro (liturgia, rosario, avisos)
 *   días    Dom Lun Mar Mie Jue Vie Sab · rangos Lun-Vie · listas Mar,Jue · "-" = sin días (aviso)
 *   horas   8a  8:30a  12p  5:30p  ·  varias: 8a,10a,12p  ·  rango: 4p-5p  ·  idioma por hora: 10a/en  ·  "-" = sin hora
 *   opciones  L=es (idioma por defecto de la línea)  f=1|2|3|4|U (frecuencia en el mes)  cita  pre  n:"nota pública"  r:"motivo de duda"
 */
import { DAYS } from '../../src/collections/Churches'
import type { Day, Frequency, Kind, Language, ScheduleRow } from '../../src/lib/horarios'

export interface DraftRow {
  church: string
  row: ScheduleRow
  /** Motivo por el que Eduardo debe revisarla; vacío = sin dudas. */
  review: string
}

const KINDS: Record<string, Kind> = { M: 'MASS', C: 'CONFESSION', A: 'ADORATION', H: 'HOLY_HOUR', O: 'OTHER' }
const DAY_CODE: Record<string, Day> = { Dom: 'SUN', Lun: 'MON', Mar: 'TUE', Mie: 'WED', Jue: 'THU', Vie: 'FRI', Sab: 'SAT' }
const LANG: Record<string, Language> = { es: 'ES', en: 'EN', bi: 'BI', la: 'LA', ot: 'OTHER' }
const FREQ: Record<string, Frequency> = { '1': 'FIRST', '2': 'SECOND', '3': 'THIRD', '4': 'FOURTH', U: 'LAST' }

function time(t: string): string {
  const m = /^(\d{1,2})(?::(\d{2}))?([ap])$/.exec(t)
  if (!m) throw new Error(`Hora mal escrita: "${t}"`)
  let h = Number(m[1])
  if (h < 1 || h > 12 || Number(m[2] ?? '0') > 59) throw new Error(`Hora fuera de rango: "${t}"`)
  if (m[3] === 'p' && h !== 12) h += 12
  if (m[3] === 'a' && h === 12) h = 0
  return `${String(h).padStart(2, '0')}:${m[2] ?? '00'}`
}

function days(spec: string): Day[] {
  if (spec === '-') return []
  const out = new Set<Day>()
  for (const part of spec.split(',')) {
    const r = /^([A-Z][a-z]{2})-([A-Z][a-z]{2})$/.exec(part)
    if (r) {
      let i = DAYS.indexOf(DAY_CODE[r[1]])
      const end = DAYS.indexOf(DAY_CODE[r[2]])
      for (let n = 0; n < 7; n++) {
        out.add(DAYS[i])
        if (i === end) break
        i = (i + 1) % 7
      }
    } else {
      if (!DAY_CODE[part]) throw new Error(`Día mal escrito: "${part}"`)
      out.add(DAY_CODE[part])
    }
  }
  return DAYS.filter((d) => out.has(d))
}

export function parseLine(church: string, line: string): DraftRow[] {
  let rest = line.trim()
  const quoted: Record<string, string> = {}
  rest = rest.replace(/\b([nr]):"([^"]*)"/g, (_, k, v) => {
    quoted[k] = v
    return ''
  })
  const parts = rest.split(/\s+/).filter(Boolean)
  const [k, daySpec, timeSpec, ...flags] = parts
  const kind = KINDS[k]
  if (!kind) throw new Error(`[${church}] Tipo desconocido en: ${line}`)
  if (!daySpec || !timeSpec) throw new Error(`[${church}] Faltan días u horas en: ${line}`)

  let defLang: Language | undefined
  let freq: Frequency = 'ALL'
  let byAppointment = false
  let forcePrecept = false
  for (const f of flags) {
    if (f.startsWith('L=')) defLang = LANG[f.slice(2)]
    else if (f.startsWith('f=')) freq = FREQ[f.slice(2)]
    else if (f === 'cita') byAppointment = true
    else if (f === 'pre') forcePrecept = true
    else throw new Error(`[${church}] Opción desconocida "${f}" en: ${line}`)
  }

  const d = days(daySpec)
  const slots = timeSpec === '-' ? [undefined] : timeSpec.split(',')
  return slots.map((slot) => {
    let start: string | undefined
    let end: string | undefined
    let lang = defLang
    if (slot) {
      const [rangePart, langPart] = slot.split('/')
      if (langPart) {
        lang = LANG[langPart]
        if (!lang) throw new Error(`[${church}] Idioma desconocido "${langPart}" en: ${line}`)
      }
      const [a, b] = rangePart.split('-')
      start = time(a)
      end = b ? time(b) : undefined
    }
    const row: ScheduleRow = {
      kind,
      days: d,
      frequency: freq,
      startTime: start,
      endTime: end,
      language: kind === 'MASS' ? lang : undefined,
      precept: kind === 'MASS' && (forcePrecept || d.includes('SUN')),
      byAppointment,
      note: quoted.n,
    }
    return { church, row, review: quoted.r ?? '' }
  })
}

export function parseChurch(church: string, block: string): DraftRow[] {
  return block
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('#'))
    .flatMap((l) => parseLine(church, l))
}
