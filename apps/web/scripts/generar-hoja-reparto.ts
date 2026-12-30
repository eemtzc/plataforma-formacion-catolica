/**
 * Genera "Reparto_de_iglesias.xlsx": una hoja para repartir las iglesias entre quienes van a conseguir
 * los horarios (llamando, visitando o revisando su sitio) y capturar lo que cada quien encuentre.
 *
 *   pnpm exec tsx --env-file=.env scripts/generar-hoja-reparto.ts <archivo.xlsx>
 *
 * Solo lee la base de datos. No inventa nada: las columnas de horarios quedan vacías.
 */
import ExcelJS from 'exceljs'
import { getPayload } from 'payload'
import config from '../src/payload.config'
import { CHURCH_TYPE_LABELS, ZONE_LABELS } from '../src/collections/Churches'

const out = process.argv[2]
if (!out) throw new Error('Falta el archivo de salida')

const payload = await getPayload({ config })
const res = await payload.find({ collection: 'churches', limit: 1000, pagination: false, depth: 0, sort: 'city', overrideAccess: true })
const churches = res.docs.filter((c) => c.published !== false).sort((a, b) => String(a.city ?? '').localeCompare(String(b.city ?? ''), 'es') || a.name.localeCompare(b.name, 'es'))

const wb = new ExcelJS.Workbook()
wb.creator = 'Hagamos Oración'

const ins = wb.addWorksheet('Instrucciones')
ins.columns = [{ width: 110 }]
for (const l of [
  'Cómo usar esta hoja',
  '',
  'Objetivo: conseguir los horarios reales de cada iglesia (misas, confesiones, adoración eucarística y hora santa).',
  '',
  '1. En la columna "Asignada a" escribe el nombre de quien se encarga de cada iglesia. Puedes filtrar por ciudad para repartir por zonas.',
  '2. Quien se encarga contacta a la iglesia (llamada, visita o su sitio web o redes) y llena las columnas de horarios con lo que le confirmen.',
  '3. Escribe los horarios tal como te los den, con día y hora. Ejemplo: "Lunes a viernes 8:00 a. m.; sábado 5:00 p. m. (inglés); domingo 8:00 a. m. y 10:00 a. m. (español)".',
  '4. En "Cómo se confirmó" elige llamada, visita, sitio web, redes sociales u otro. En "Con quién habló" anota la persona o la fuente.',
  '5. Cuando termines una iglesia, cambia "Estado" a "Confirmado". Si no contestan, pon "Sin respuesta" y anota la fecha en "Fecha de contacto".',
  '6. No escribas horarios que no te hayan confirmado. Si algo no se sabe, déjalo vacío o anótalo en "Notas".',
  '7. Cuando la hoja esté llena, se pasa a la hoja de revisión de horarios (Horarios_para_revisar.xlsx) y de ahí al panel. Nada se publica sin que lo revises.',
  '',
  'La columna "Texto original de la diócesis" es solo referencia: es lo que dice la página de la diócesis y puede estar incompleto o desactualizado.',
]) ins.addRow([l])
ins.getRow(1).font = { bold: true, size: 14 }

const ws = wb.addWorksheet('Iglesias')
const HEAD = [
  ['#', 5], ['Iglesia', 38], ['Tipo', 12], ['Ciudad', 16], ['Zona', 18], ['Dirección', 30], ['Teléfono', 16], ['Sitio web', 28], ['Párroco o administrador', 26],
  ['Asignada a', 18], ['Estado', 16], ['Fecha de contacto', 14], ['Cómo se confirmó', 16], ['Con quién habló', 22],
  ['Misas (días, horas e idioma)', 42], ['Confesiones', 28], ['Adoración Eucarística', 28], ['Hora Santa', 24], ['Notas', 30],
  ['Texto original de la diócesis (solo referencia)', 60],
] as const
ws.columns = HEAD.map(([header, width]) => ({ header, width }))
const head = ws.getRow(1)
head.font = { bold: true, color: { argb: 'FFFFFFFF' } }
head.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1F3A5F' } }
head.alignment = { vertical: 'middle', wrapText: true }
head.height = 32

let n = 0
for (const c of churches) {
  n++
  const hasHours = Array.isArray(c.schedules) && c.schedules.length > 0
  ws.addRow([
    n, c.name, CHURCH_TYPE_LABELS[c.type as keyof typeof CHURCH_TYPE_LABELS] ?? c.type, c.city ?? '', c.zone ? ZONE_LABELS[c.zone as keyof typeof ZONE_LABELS] ?? c.zone : '',
    c.address ?? '', c.phone ?? '', c.website ?? '', c.pastor ?? '',
    '', hasHours ? 'Ya verificada' : 'Pendiente', '', '', '', '', '', '', '', hasHours ? 'Ya tiene horarios estructurados en el panel.' : '', (c.scheduleText as string | undefined) ?? '',
  ])
}
const last = n + 1
ws.views = [{ state: 'frozen', xSplit: 2, ySplit: 1 }]
ws.autoFilter = { from: 'A1', to: { row: 1, column: HEAD.length } }
for (let r = 2; r <= last; r++) {
  ws.getRow(r).alignment = { vertical: 'top', wrapText: true }
  ws.getCell(`K${r}`).dataValidation = { type: 'list', allowBlank: true, formulae: ['"Pendiente,En proceso,Confirmado,Sin respuesta,Ya verificada"'] }
  ws.getCell(`M${r}`).dataValidation = { type: 'list', allowBlank: true, formulae: ['"Llamada,Visita,Sitio web,Redes sociales,Otro"'] }
  for (const col of ['J', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R', 'S']) ws.getCell(`${col}${r}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFF8E1' } }
}

// Resumen por ciudad, para repartir por zonas.
const res2 = wb.addWorksheet('Por ciudad')
res2.columns = [{ header: 'Ciudad', width: 24 }, { header: 'Iglesias', width: 10 }, { header: 'Pendientes', width: 12 }]
res2.getRow(1).font = { bold: true }
const byCity = new Map<string, { t: number; p: number }>()
for (const c of churches) {
  const k = String(c.city || 'Sin ciudad')
  const v = byCity.get(k) ?? { t: 0, p: 0 }
  v.t++
  if (!(Array.isArray(c.schedules) && c.schedules.length > 0)) v.p++
  byCity.set(k, v)
}
for (const [k, v] of [...byCity].sort((a, b) => b[1].t - a[1].t || a[0].localeCompare(b[0], 'es'))) res2.addRow([k, v.t, v.p])

await wb.xlsx.writeFile(out)
console.log(`${churches.length} iglesias, ${[...byCity.values()].reduce((a, v) => a + v.p, 0)} pendientes, ${byCity.size} ciudades -> ${out}`)
process.exit(0)
