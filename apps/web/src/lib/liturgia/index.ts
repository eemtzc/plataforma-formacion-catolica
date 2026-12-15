/**
 * Motor litúrgico determinista (calendario romano general, solo tiempos del año).
 *
 * - Sin IA, sin red, sin dependencias de Next ni de Payload (se puede mover a un paquete aparte).
 * - Las fechas son cadenas 'AAAA-MM-DD' y se calculan en días UTC enteros: no dependen de la zona horaria.
 *
 * LO QUE NO INCLUYE (a propósito, hasta tener fuentes verificadas):
 * - Santos, memorias, fiestas ni solemnidades de fecha fija (por ejemplo la Inmaculada Concepción, 8 de diciembre,
 *   cuyo color propio es blanco aunque caiga en Adviento). El color que devuelve es el del TIEMPO.
 * - Excepciones regionales (Epifanía, Ascensión o Corpus Christi trasladados al domingo, calendarios diocesanos).
 *   El fin del Tiempo de Navidad usa la regla del calendario general: Bautismo del Señor = domingo después del 6 de enero.
 *   En Estados Unidos puede diferir en algunos años (cuando la Epifanía cae el 7 u 8 de enero).
 * - Las lecturas del día: no se calculan; requieren la tabla del leccionario.
 */

export type Season = 'ADVENT' | 'CHRISTMAS' | 'ORDINARY' | 'LENT' | 'TRIDUUM' | 'EASTER'
export type LiturgicalColor = 'PURPLE' | 'ROSE' | 'GREEN' | 'WHITE' | 'RED'
export type SundayCycle = 'A' | 'B' | 'C'
export type FerialCycle = 'I' | 'II'

export const SEASON_NAME: Record<Season, string> = {
  ADVENT: 'Adviento',
  CHRISTMAS: 'Navidad',
  ORDINARY: 'Tiempo Ordinario',
  LENT: 'Cuaresma',
  TRIDUUM: 'Triduo Pascual',
  EASTER: 'Pascua',
}

export const COLOR_NAME: Record<LiturgicalColor, string> = {
  PURPLE: 'Morado',
  ROSE: 'Rosa',
  GREEN: 'Verde',
  WHITE: 'Blanco',
  RED: 'Rojo',
}

const WEEKDAY_ES = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']
const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII']

// ---------- Fechas como días enteros ----------

const MS_DAY = 86_400_000

function toDays(ymd: string): number {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd)
  if (!m) throw new Error(`Fecha inválida (se espera AAAA-MM-DD): ${ymd}`)
  const t = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
  const back = new Date(t)
  if (back.getUTCMonth() !== Number(m[2]) - 1) throw new Error(`Fecha inexistente: ${ymd}`)
  return t / MS_DAY
}

function fromDays(days: number): string {
  return new Date(days * MS_DAY).toISOString().slice(0, 10)
}

const civil = (y: number, m: number, d: number) => toDays(`${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`)
const dow = (days: number) => new Date(days * MS_DAY).getUTCDay() // 0 = domingo
const sundayOnOrBefore = (days: number) => days - dow(days)
const yearOf = (days: number) => new Date(days * MS_DAY).getUTCFullYear()

/** Fecha de hoy en El Paso (Mountain Time), como 'AAAA-MM-DD'. */
export function todayInElPaso(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Denver' }).format(now)
}

// ---------- Fechas clave ----------

/** Domingo de Pascua (calendario gregoriano; algoritmo de Meeus/Jones/Butcher). */
export function easterDays(year: number): number {
  const a = year % 19
  const b = Math.floor(year / 100)
  const c = year % 100
  const d = Math.floor(b / 4)
  const e = b % 4
  const f = Math.floor((b + 8) / 25)
  const g = Math.floor((b - f + 1) / 3)
  const h = (19 * a + b - d - g + 15) % 30
  const i = Math.floor(c / 4)
  const k = c % 4
  const l = (32 + 2 * e + 2 * i - h - k) % 7
  const m = Math.floor((a + 11 * h + 22 * l) / 451)
  const month = Math.floor((h + l - 7 * m + 114) / 31)
  const day = ((h + l - 7 * m + 114) % 31) + 1
  return civil(year, month, day)
}

export const easter = (year: number) => fromDays(easterDays(year))

/** Primer domingo de Adviento del año civil dado. */
function adventStartDays(year: number): number {
  const dec24 = civil(year, 12, 24)
  const fourthSunday = dec24 - dow(dec24) // domingo en o antes del 24 de diciembre
  return fourthSunday - 21
}
export const adventStart = (year: number) => fromDays(adventStartDays(year))

/** Bautismo del Señor: domingo después del 6 de enero (regla del calendario general). */
function baptismDays(year: number): number {
  const jan6 = civil(year, 1, 6)
  return jan6 + (7 - dow(jan6))
}

/** Año litúrgico en curso: el año civil en que empezó su Adviento. */
export function liturgicalYearOf(date: string): number {
  const d = toDays(date)
  const y = yearOf(d)
  return d >= adventStartDays(y) ? y : y - 1
}

/** Ciclo dominical: resto de (año del Adviento) entre 3: 0 = A, 1 = B, 2 = C. */
export function sundayCycle(liturgicalYear: number): SundayCycle {
  return (['A', 'B', 'C'] as const)[liturgicalYear % 3]
}

// ---------- Tiempos del año ----------

export interface SeasonSpan {
  season: Season
  name: string
  /** Etiqueta para el gráfico; distingue los dos tramos del Tiempo Ordinario. */
  label: string
  start: string // inclusive
  end: string // inclusive
  days: number
}

/** Los tiempos del año litúrgico que empieza en el Adviento del año civil `liturgicalYear`. */
export function seasonsOfYear(liturgicalYear: number): SeasonSpan[] {
  const y = liturgicalYear
  const adv = adventStartDays(y)
  const nextAdv = adventStartDays(y + 1)
  const baptism = baptismDays(y + 1)
  const easterD = easterDays(y + 1)
  const ash = easterD - 46
  const pentecost = easterD + 49

  const raw: Array<[Season, string, number, number]> = [
    ['ADVENT', 'Adviento', adv, civil(y, 12, 24)],
    ['CHRISTMAS', 'Navidad', civil(y, 12, 25), baptism],
    ['ORDINARY', 'Tiempo Ordinario', baptism + 1, ash - 1],
    ['LENT', 'Cuaresma', ash, easterD - 4],
    ['TRIDUUM', 'Triduo Pascual', easterD - 3, easterD - 1],
    ['EASTER', 'Pascua', easterD, pentecost],
    ['ORDINARY', 'Tiempo Ordinario', pentecost + 1, nextAdv - 1],
  ]
  return raw.map(([season, label, s, e]) => ({
    season,
    name: SEASON_NAME[season],
    label,
    start: fromDays(s),
    end: fromDays(e),
    days: e - s + 1,
  }))
}

// ---------- Información de un día ----------

export interface LiturgicalDay {
  date: string
  weekday: string // 'martes'
  isSunday: boolean
  season: Season
  seasonName: string
  /** Número de semana del tiempo (Adviento, Cuaresma, Pascua, Ordinario); null si no aplica. */
  week: number | null
  /** Domingo de Adviento/Cuaresma/Pascua/Ordinario o fiesta del Señor con nombre propio, si lo hay. */
  special: string | null
  color: LiturgicalColor | null // null = sin color propio ese día (Sábado Santo)
  colorName: string | null
  /** Título en español, por ejemplo 'Martes de la 3.ª semana de Adviento'. */
  title: string
  liturgicalYear: number
  sundayCycle: SundayCycle
  /**
   * Ciclo ferial bienal del año litúrgico en curso: Año I si el año civil en que termina es impar, II si es par.
   * (Adviento 2026 pertenece al año litúrgico 2026-2027, cuyas ferias del Tiempo Ordinario caen en 2027: Año I.)
   * Criterio por validar contra la fuente oficial antes de publicar.
   */
  ferialCycle: FerialCycle
  /** El ciclo ferial solo rige las lecturas de las ferias del Tiempo Ordinario. */
  ferialApplies: boolean
}

const ordinal = (n: number) => `${n}.ª`
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

export function dayInfo(date: string): LiturgicalDay {
  const d = toDays(date)
  const wd = dow(d)
  const isSunday = wd === 0
  const ly = liturgicalYearOf(date)
  const spans = seasonsOfYear(ly)
  const span = spans.find((s) => d >= toDays(s.start) && d <= toDays(s.end))
  if (!span) throw new Error(`No se pudo ubicar ${date} en el año litúrgico ${ly}`)

  const easterD = easterDays(ly + 1)
  const ash = easterD - 46
  const pentecost = easterD + 49
  const nextAdv = adventStartDays(ly + 1)
  const sunday = sundayOnOrBefore(d)
  const dayName = cap(WEEKDAY_ES[wd])

  let week: number | null = null
  let special: string | null = null
  let color: LiturgicalColor | null = null
  let title = ''

  switch (span.season) {
    case 'ADVENT': {
      week = (sunday - toDays(span.start)) / 7 + 1
      color = 'PURPLE'
      if (isSunday) {
        special = `Domingo ${ROMAN[week]} de Adviento`
        if (week === 3) {
          special += ' (Gaudete)'
          color = 'ROSE'
        }
        title = special
      } else {
        title = `${dayName} de la ${ordinal(week)} semana de Adviento`
      }
      break
    }
    case 'CHRISTMAS': {
      color = 'WHITE'
      if (date.endsWith('-12-25')) special = 'Natividad del Señor'
      else if (d === baptismDays(ly + 1)) special = 'Bautismo del Señor'
      title = special ?? `${dayName} del Tiempo de Navidad`
      break
    }
    case 'ORDINARY': {
      color = 'GREEN'
      const first = span.start === fromDays(baptismDays(ly + 1) + 1)
      if (first) {
        // Semana 1 empieza el lunes después del Bautismo; el domingo siguiente es el II.
        week = (sunday - baptismDays(ly + 1)) / 7 + 1
      } else {
        // Se cuenta hacia atrás desde Cristo Rey (semana 34), el domingo antes del Adviento.
        week = 34 - (nextAdv - 7 - sunday) / 7
      }
      if (isSunday) {
        if (d === nextAdv - 7) {
          special = 'Nuestro Señor Jesucristo, Rey del Universo'
          color = 'WHITE'
        } else if (!first && d === pentecost + 7) {
          special = 'Santísima Trinidad'
          color = 'WHITE'
        } else {
          special = `Domingo ${week} del Tiempo Ordinario`
        }
        title = special
      } else {
        title = `${dayName} de la ${ordinal(week)} semana del Tiempo Ordinario`
      }
      break
    }
    case 'LENT': {
      color = 'PURPLE'
      const firstSunday = easterD - 42
      if (d === ash) {
        special = 'Miércoles de Ceniza'
        title = special
      } else if (d < firstSunday) {
        title = `${dayName} después de Ceniza`
      } else if (d >= easterD - 7) {
        // Domingo de Ramos y días de la Semana Santa
        week = null
        if (isSunday) {
          special = 'Domingo de Ramos de la Pasión del Señor'
          color = 'RED'
          title = special
        } else {
          title = `${dayName} de la Semana Santa`
        }
      } else {
        week = (sunday - firstSunday) / 7 + 1
        if (isSunday) {
          special = `Domingo ${ROMAN[week]} de Cuaresma`
          if (week === 4) {
            special += ' (Laetare)'
            color = 'ROSE'
          }
          title = special
        } else {
          title = `${dayName} de la ${ordinal(week)} semana de Cuaresma`
        }
      }
      break
    }
    case 'TRIDUUM': {
      if (d === easterD - 3) {
        special = 'Jueves Santo'
        color = 'WHITE'
      } else if (d === easterD - 2) {
        special = 'Viernes Santo de la Pasión del Señor'
        color = 'RED'
      } else {
        special = 'Sábado Santo'
        color = null // sin Misa durante el día; la Vigilia Pascual ya es blanca (Pascua)
      }
      title = special
      break
    }
    case 'EASTER': {
      color = 'WHITE'
      week = (sunday - easterD) / 7 + 1
      if (d === easterD) special = 'Domingo de Pascua de la Resurrección del Señor'
      else if (d === pentecost) {
        special = 'Domingo de Pentecostés'
        color = 'RED'
      } else if (isSunday) special = `Domingo ${ROMAN[week]} de Pascua`
      title = special ?? `${dayName} de la ${ordinal(week)} semana de Pascua`
      if (d > easterD && d < easterD + 7) title = `${dayName} de la Octava de Pascua`
      break
    }
  }

  return {
    date,
    weekday: WEEKDAY_ES[wd],
    isSunday,
    season: span.season,
    seasonName: SEASON_NAME[span.season],
    week,
    special,
    color,
    colorName: color ? COLOR_NAME[color] : null,
    title,
    liturgicalYear: ly,
    sundayCycle: sundayCycle(ly),
    ferialCycle: (ly + 1) % 2 === 1 ? 'I' : 'II',
    ferialApplies: span.season === 'ORDINARY',
  }
}

/** Fechas móviles del año litúrgico que dibuja el gráfico. */
export function movableMarks(liturgicalYear: number): Array<{ key: string; label: string; date: string }> {
  const easterD = easterDays(liturgicalYear + 1)
  const adv = adventStartDays(liturgicalYear)
  return [
    { key: 'gaudete', label: 'Gaudete (domingo rosa)', date: fromDays(adv + 14) },
    { key: 'ceniza', label: 'Miércoles de Ceniza', date: fromDays(easterD - 46) },
    { key: 'laetare', label: 'Laetare (domingo rosa)', date: fromDays(easterD - 21) },
    { key: 'pascua', label: 'Domingo de Pascua', date: fromDays(easterD) },
    { key: 'pentecostes', label: 'Pentecostés', date: fromDays(easterD + 49) },
  ]
}
