import type { Payload } from 'payload'
import type { Celebration } from '@/payload-types'
import type { Season } from '@/lib/liturgia'

const dow = (date: string) => new Date(`${date}T00:00:00Z`).getUTCDay()
export const isSunday = (date: string): boolean => dow(date) === 0

/** Precepto real de ese día: si la dispensa aplica (sábado o lunes), no es de precepto. */
export const effectivePrecept = (c: Pick<Celebration, 'precept' | 'preceptDispensed'>, date: string): boolean =>
  Boolean(c.precept) && !(c.preceptDispensed && (dow(date) === 6 || dow(date) === 1))

const OF_THE_LORD = /Señor|Santa Cruz|Letrán/

/**
 * Precedencia mínima entre celebraciones y domingos o días fuertes (Normas universales sobre el año litúrgico):
 * - En los domingos de Adviento, Cuaresma y Pascua solo se muestran las fechas calculadas para ese año.
 * - En los domingos de Navidad y Tiempo Ordinario solo se muestran solemnidades, fechas calculadas y fiestas del Señor.
 * - En el Triduo Pascual no se muestra ninguna.
 * Pendiente de validar con el sacerdote asesor.
 */
export function applyPrecedence(date: string, list: Celebration[], season: Season): Celebration[] {
  if (season === 'TRIDUUM') return []
  if (!isSunday(date)) return list
  if (season === 'ADVENT' || season === 'LENT' || season === 'EASTER') return list.filter((c) => c.year != null)
  return list.filter((c) => c.year != null || c.rank === 'SOLEMNITY' || (c.rank === 'FEAST' && OF_THE_LORD.test(c.title)))
}

/** Celebraciones publicadas de una fecha AAAA-MM-DD: las de cada año y las de ese año en concreto. */
export async function celebrationsOn(payload: Payload, date: string): Promise<Celebration[]> {
  const [y, m, d] = date.split('-').map(Number)
  const res = await payload.find({
    collection: 'celebrations',
    where: {
      and: [
        { published: { equals: true } },
        { month: { equals: m } },
        { day: { equals: d } },
        { or: [{ year: { exists: false } }, { year: { equals: y } }] },
      ],
    },
    limit: 10,
    depth: 0,
    overrideAccess: true,
  })
  return res.docs.map((c) => ({ ...c, precept: effectivePrecept(c, date) }))
}
