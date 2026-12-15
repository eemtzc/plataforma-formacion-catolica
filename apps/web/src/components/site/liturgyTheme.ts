import type { LiturgicalColor, Season } from '@/lib/liturgia'

/** Color de relleno y de texto para cada color litúrgico (pares ya verificados en el prototipo D7). */
export const COLOR_FILL: Record<LiturgicalColor, { bg: string; fg: string }> = {
  PURPLE: { bg: '#69448e', fg: '#ffffff' }, // 7.45
  ROSE: { bg: '#b5527a', fg: '#ffffff' }, // 4.72
  GREEN: { bg: '#386b48', fg: '#ffffff' }, // 6.24
  RED: { bg: '#9d3039', fg: '#ffffff' }, // 7.20
  WHITE: { bg: '#fbf9f3', fg: '#142d4e' },
}

/** Color con que se dibuja cada tiempo del año en la franja y en el rosetón. */
export const SEASON_COLOR: Record<Season, LiturgicalColor> = {
  ADVENT: 'PURPLE',
  CHRISTMAS: 'WHITE',
  ORDINARY: 'GREEN',
  LENT: 'PURPLE',
  TRIDUUM: 'RED',
  EASTER: 'WHITE',
}

const dateFmt = (opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('es-MX', { timeZone: 'UTC', ...opts })
const at = (ymd: string) => new Date(`${ymd}T00:00:00Z`)

export const longDate = (ymd: string) => dateFmt({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(at(ymd))
export const shortDate = (ymd: string) => dateFmt({ day: 'numeric', month: 'short' }).format(at(ymd)).replace('.', '')
export const dayIndex = (from: string, to: string) => Math.round((at(to).getTime() - at(from).getTime()) / 86_400_000)

export const READINGS_URL = 'https://bible.usccb.org/es/lectura-diaria-biblia'

/** Fondo de un tiempo que NO es el actual: se mezcla con el azul oscuro, pero el texto sigue a plena intensidad. */
export const dimmed = (bg: string) => `color-mix(in srgb, ${bg} 62%, #0b1a2f)`
