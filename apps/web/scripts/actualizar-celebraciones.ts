/**
 * Ajustes a las celebraciones cargadas del misal, con la USCCB como fuente (consulta del 2026-12-29):
 * - Santa María Magdalena (22 de julio): fiesta, no memoria.
 * - Nuestra Señora de Guadalupe (12 de diciembre) y San Juan Pablo II (22 de octubre): agregadas.
 * - 1 de enero, 15 de agosto y 1 de noviembre: no son de precepto si caen en sábado o lunes (dispensa USCCB).
 * - Ascensión: se traslada al domingo en las provincias fuera de Boston, Hartford, Nueva York, Omaha y Filadelfia.
 * Idempotente. Uso: pnpm exec tsx --env-file=.env scripts/actualizar-celebraciones.ts
 */
import { getPayload } from 'payload'
import config from '../src/payload.config'
import { easter } from '../src/lib/liturgia'

const USCCB_CAL = 'USCCB, Liturgical Calendar for the Dioceses of the United States of America: https://www.usccb.org/resources/2026cal.pdf'
const USCCB_NORMA = 'USCCB, Normas complementarias, canon 1246: https://www.usccb.org/beliefs-and-teachings/what-we-believe/canon-law/complementary-norms/canon-1246'
const USCCB_JPII = 'USCCB: https://www.usccb.org/prayer-and-worship/liturgical-year-and-calendar/saint-john-paul-ii'

const payload = await getPayload({ config: await config })
const one = async (where: object) => (await payload.find({ collection: 'celebrations', where: where as never, limit: 50, depth: 0, overrideAccess: true })).docs

// 1. Magdalena
for (const c of await one({ and: [{ month: { equals: 7 } }, { day: { equals: 22 } }, { title: { equals: 'Santa María Magdalena' } }] })) {
  await payload.update({ collection: 'celebrations', id: c.id, overrideAccess: true, data: { rank: 'FEAST', source: `${c.source}; categoría de fiesta según la USCCB (${USCCB_CAL})` } })
}

// 2. Agregadas
const add = async (data: Record<string, unknown>) => {
  const f = await one({ and: [{ month: { equals: data.month } }, { day: { equals: data.day } }, { title: { equals: data.title } }] })
  if (f.length === 0) await payload.create({ collection: 'celebrations', overrideAccess: true, data: { published: true, precept: false, ...data } as never })
}
await add({ month: 12, day: 12, title: 'Nuestra Señora de Guadalupe', rank: 'FEAST', source: USCCB_CAL })
await add({ month: 10, day: 22, title: 'San Juan Pablo II, Papa', rank: 'OPTIONAL_MEMORIAL', source: USCCB_JPII })

// 3. Dispensa en sábado o lunes
for (const [m, d] of [[8, 15], [11, 1]]) {
  for (const c of await one({ and: [{ month: { equals: m } }, { day: { equals: d } }, { precept: { equals: true } }] })) {
    await payload.update({ collection: 'celebrations', id: c.id, overrideAccess: true, data: { preceptDispensed: true, source: `${c.source}; dispensa en sábado o lunes: ${USCCB_NORMA}` } })
  }
}
for (const c of await one({ and: [{ month: { equals: 1 } }, { day: { equals: 1 } }, { year: { exists: true } }] })) {
  await payload.delete({ collection: 'celebrations', id: c.id, overrideAccess: true }) // filas por año, reemplazadas por una sola con dispensa
}
await add({ month: 1, day: 1, title: 'Santa María, Madre de Dios', rank: 'SOLEMNITY', precept: true, preceptDispensed: true, source: `Misal Romano Diario, Calendario Romano General; dispensa en sábado o lunes: ${USCCB_NORMA}` })

// 4. Ascensión al domingo (séptimo domingo de Pascua)
for (const c of await one({ title: { equals: 'La Ascensión del Señor' } })) await payload.delete({ collection: 'celebrations', id: c.id, overrideAccess: true })
const addDays = (iso: string, n: number) => new Date(Date.parse(`${iso}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10)
for (const y of [2027, 2028]) {
  const [yy, m, d] = addDays(easter(y), 42).split('-').map(Number)
  await payload.create({ collection: 'celebrations', overrideAccess: true, data: { month: m, day: d, year: yy, title: 'La Ascensión del Señor', rank: 'SOLEMNITY', precept: true, published: true, source: `${USCCB_CAL} (trasladada al domingo en las provincias fuera de Boston, Hartford, Nueva York, Omaha y Filadelfia); ${USCCB_NORMA}` } })
}
console.log('listo')
process.exit(0)
