/**
 * Carga el Calendario Romano General (scripts/datos/calendario-romano.txt, transcrito del Misal Romano Diario)
 * y las fechas movibles de los próximos años en la colección "Celebraciones del día".
 * Es idempotente: no duplica lo que ya existe (mes, día, año y título).
 * Uso: pnpm exec tsx --env-file=.env scripts/cargar-celebraciones.ts [--apply]
 */
import { readFileSync } from 'node:fs'
import { getPayload } from 'payload'
import config from '../src/payload.config'
import { adventStart, easter } from '../src/lib/liturgia'

type Rank = 'SOLEMNITY' | 'FEAST' | 'MEMORIAL' | 'OPTIONAL_MEMORIAL' | 'OTHER'
const RANK: Record<string, Rank> = { S: 'SOLEMNITY', F: 'FEAST', M: 'MEMORIAL', O: 'OPTIONAL_MEMORIAL', X: 'OTHER' }
const SRC_CAL = 'Misal Romano Diario, Calendario Romano General (págs. XXIII a XXVIII)'
const SRC_TABLA = 'Misal Romano Diario, Tabla I: Fiestas de precepto (columna Estados Unidos)'
// Fiestas de precepto fijas según la Tabla I (Estados Unidos). El 1 de enero se carga por año (regla C).
const PRECEPT_FIXED = new Set(['08-15', '11-01', '12-08', '12-25'])

interface Row { month: number; day: number; year?: number; title: string; rank: Rank; precept: boolean; source: string }
const rows: Row[] = []

for (const line of readFileSync(new URL('./datos/calendario-romano.txt', import.meta.url), 'utf8').split('\n')) {
  if (!line.trim() || line.startsWith('#')) continue
  const [md, r, title] = line.split('|')
  const [month, day] = md.split('-').map(Number)
  rows.push({ month, day, title: title.trim(), rank: RANK[r], precept: PRECEPT_FIXED.has(md), source: SRC_CAL })
}

// 1 de enero, Santa María, Madre de Dios: de precepto, salvo sábado o lunes (regla C de la Tabla I).
for (let year = 2027; year <= 2035; year++) {
  const dow = new Date(Date.UTC(year, 0, 1)).getUTCDay()
  rows.push({ month: 1, day: 1, year, title: 'Santa María, Madre de Dios', rank: 'SOLEMNITY', precept: dow !== 6 && dow !== 1, source: `${SRC_CAL}; ${SRC_TABLA}` })
}

// Fechas movibles (calculadas con el motor litúrgico), años 2027 y 2028.
const addDays = (iso: string, n: number) => new Date(Date.parse(`${iso}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10)
const dowOf = (iso: string) => new Date(`${iso}T00:00:00Z`).getUTCDay()
const mv = (iso: string, title: string, rank: Rank, precept: boolean, source = SRC_CAL) => {
  const [y, m, d] = iso.split('-').map(Number)
  rows.push({ month: m, day: d, year: y, title, rank, precept, source })
}
for (const y of [2027, 2028]) {
  let epi = `${y}-01-02`
  while (dowOf(epi) !== 0) epi = addDays(epi, 1) // domingo entre el 2 y el 8 de enero
  mv(epi, 'La Epifanía del Señor', 'SOLEMNITY', true)
  mv(Number(epi.slice(8)) >= 7 ? addDays(epi, 1) : addDays(epi, 7), 'El Bautismo del Señor', 'FEAST', Number(epi.slice(8)) < 7)
  const e = easter(y)
  mv(addDays(e, 39), 'La Ascensión del Señor', 'SOLEMNITY', true, SRC_TABLA)
  mv(addDays(e, 56), 'La Santísima Trinidad', 'SOLEMNITY', true)
  mv(addDays(e, 63), 'El Cuerpo y la Sangre de Cristo', 'SOLEMNITY', true, SRC_TABLA)
  mv(addDays(e, 68), 'El Sagrado Corazón de Jesús', 'SOLEMNITY', false)
  mv(addDays(e, 69), 'El Corazón Inmaculado de María', 'OPTIONAL_MEMORIAL', false)
  mv(addDays(adventStart(y), -7), 'N. S. Jesucristo, Rey del Universo', 'SOLEMNITY', true)
  let hf = `${y}-12-26`
  if (dowOf(`${y}-12-25`) === 0) hf = `${y}-12-30`
  else while (dowOf(hf) !== 0) hf = addDays(hf, 1)
  mv(hf, 'La Sagrada Familia: Jesús, María y José', 'FEAST', Number(hf.slice(8)) === 30 ? false : true)
}

if (process.argv.includes("--lista")) { for (const r of rows.filter((x) => x.year)) console.log(`${r.year}-${String(r.month).padStart(2, "0")}-${String(r.day).padStart(2, "0")} ${r.precept ? "PRECEPTO" : "-"} ${r.title}`); process.exit(0) }
const apply = process.argv.includes('--apply')
const payload = await getPayload({ config: await config })
let created = 0, existing = 0
for (const r of rows) {
  const found = await payload.find({
    collection: 'celebrations',
    where: { and: [{ month: { equals: r.month } }, { day: { equals: r.day } }, { title: { equals: r.title } }, r.year ? { year: { equals: r.year } } : { year: { exists: false } }] },
    limit: 1, depth: 0, overrideAccess: true,
  })
  if (found.totalDocs > 0) { existing++; continue }
  if (apply) await payload.create({ collection: 'celebrations', overrideAccess: true, data: { ...r, published: true } })
  created++
}
console.log(`${apply ? 'Creadas' : 'Se crearían'}: ${created} · ya existían: ${existing} · total en el archivo: ${rows.length}`)
process.exit(0)
