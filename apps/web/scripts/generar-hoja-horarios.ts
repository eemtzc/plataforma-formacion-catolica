/**
 * Genera la hoja de Excel "Horarios_para_revisar.xlsx" a partir del BORRADOR (scripts/borrador/data.ts)
 * y del texto original de cada iglesia en la base de datos.
 *
 *   pnpm exec tsx --env-file=.env scripts/generar-hoja-horarios.ts <carpeta-de-salida>
 *
 * La hoja es el archivo vivo: Eduardo la corrige, y scripts/import-horarios.ts la carga al panel.
 */
import ExcelJS from 'exceljs'
import { getPayload } from 'payload'
import config from '../src/payload.config'
import { norm } from '../src/lib/churchImport'
import { toSheetCells } from '../src/lib/horarios'
import { BORRADOR, SIN_HORARIOS_NOTA } from './borrador/data'
import { parseChurch } from './borrador/dsl'

const outDir = process.argv[2]

const HEAD = ['Iglesia', 'Tipo', 'Días', 'Frecuencia', 'Hora inicio', 'Hora fin', 'Idioma', 'Precepto', 'Por cita', 'Nota (se muestra al público)', 'Revisar (borra esto cuando lo apruebes)', 'Texto original de la diócesis (solo referencia)']

async function main() {
  if (!outDir) throw new Error('Falta la carpeta de salida')
  const payload = await getPayload({ config })
  const res = await payload.find({ collection: 'churches', limit: 1000, pagination: false, depth: 0, sort: 'name', overrideAccess: true })
  const byName = new Map(res.docs.map((c) => [norm(c.name), c]))

  // Cada iglesia del panel debe estar en el borrador, y cada nombre del borrador debe existir.
  const missing = res.docs.filter((c) => !(c.name in BORRADOR)).map((c) => c.name)
  const unknown = Object.keys(BORRADOR).filter((n) => !byName.has(norm(n)))
  if (missing.length || unknown.length) throw new Error(`Iglesias sin borrador: ${missing.join('; ') || '-'} · Nombres que no existen en el panel: ${unknown.join('; ') || '-'}`)

  const wb = new ExcelJS.Workbook()
  wb.creator = 'Claude (borrador para revisión de Eduardo)'

  // ---------- Instrucciones ----------
  const ins = wb.addWorksheet('Instrucciones')
  ins.columns = [{ width: 110 }]
  const lines = [
    ['CÓMO USAR ESTA HOJA'],
    [''],
    ['Esta hoja es un BORRADOR preparado por Claude a partir del texto que publicó la diócesis (consulta del 12/12/2026). Nada se carga al sitio hasta que tú lo apruebes.'],
    [''],
    ['1. Ve a la hoja "Horarios". Cada fila es UN horario de UNA iglesia. Una iglesia puede tener muchas filas.'],
    ['2. Las filas con texto en la columna "Revisar" son las que Claude dudó. Corrige lo que haga falta y BORRA el texto de "Revisar" cuando la fila esté bien.'],
    ['3. Las filas con "Revisar" vacío se consideran aprobadas. Revísalas también: son una transcripción mía.'],
    ['4. Para agregar un horario, copia una fila y cambia los datos (repite el nombre exacto de la iglesia). Para quitar uno, borra la fila.'],
    ['5. Cuando tengas la hoja lista, avísame. Yo la importo: primero una simulación, luego la carga. Solo se cargan las filas sin texto en "Revisar".'],
    ['6. Cada vez que consigas información nueva, actualiza esta hoja (o el Excel de iglesias) y avísame; se vuelve a importar sin duplicar.'],
    [''],
    ['VALORES PERMITIDOS'],
    ['Tipo: Misa, Confesión, Adoración Eucarística (exposición del Santísimo), Hora santa u Otro (liturgia de la Palabra, rosario, devociones, avisos).'],
    ['Días: Dom, Lun, Mar, Mie, Jue, Vie, Sab. Varios: "Lun,Mie,Vie". Rango: "Lun-Vie". Vacío = aviso sin día (por ejemplo "Días de precepto: según se anuncie").'],
    ['Frecuencia: Todos (cada semana), 1.º, 2.º, 3.º, 4.º o Último (del mes). Ejemplo: Vie + 1.º = primer viernes del mes.'],
    ['Hora inicio / Hora fin: formato de 24 horas, por ejemplo 08:30 o 17:00. También se acepta "5:00 pm". La hora fin es opcional.'],
    ['Idioma (solo misas): Español, Inglés, Bilingüe, Latín u Otro. Vacío = el texto de la diócesis no lo dice.'],
    ['Precepto (solo misas): Sí o vacío. Se marcó Sí en las misas del domingo y en las del sábado que el texto llama "anticipada" o "vigilia".'],
    ['Por cita: Sí si la atención es (también) con cita previa o llamando a la oficina.'],
    ['Nota: texto corto que verá el público junto al horario (por ejemplo "En la capilla").'],
    [''],
    ['CRITERIOS QUE USÓ CLAUDE (puedes cambiarlos)'],
    ['• Cuando el texto dice "Daily Mass" sin días, se escribió lunes a viernes y se marcó para revisar.'],
    ['• Si el texto no da el idioma, la hora o el día, ese dato se dejó vacío y la fila se marcó. No se adivinó.'],
    ['• Las misas del sábado por la tarde que NO dicen "anticipada" ni "vigilia" no se marcaron como de precepto. Decide si quieres marcarlas todas.'],
    ['• Hay iglesias cuyo texto mezcla misas de varias misiones (grupo de Pecos, Presidio, Marfa): están marcadas.'],
  ]
  lines.forEach((l, i) => {
    const c = ins.addRow(l).getCell(1)
    c.alignment = { wrapText: true, vertical: 'top' }
    if (['CÓMO USAR ESTA HOJA', 'VALORES PERMITIDOS', 'CRITERIOS QUE USÓ CLAUDE (puedes cambiarlos)'].includes(l[0])) c.font = { bold: true, size: 13, color: { argb: 'FF142D4E' } }
  })

  // ---------- Horarios ----------
  const ws = wb.addWorksheet('Horarios', { views: [{ state: 'frozen', ySplit: 1, xSplit: 1 }] })
  ws.columns = [{ width: 38 }, { width: 12 }, { width: 18 }, { width: 12 }, { width: 11 }, { width: 11 }, { width: 12 }, { width: 10 }, { width: 9 }, { width: 44 }, { width: 52 }, { width: 70 }]
  const head = ws.addRow(HEAD)
  head.eachCell((c) => {
    c.font = { bold: true, color: { argb: 'FFFFFFFF' } }
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF142D4E' } }
    c.alignment = { wrapText: true, vertical: 'middle' }
  })
  head.height = 34

  let total = 0
  let flagged = 0
  const noData: Array<[string, string]> = []
  const order = res.docs.map((c) => c.name)
  for (const name of order) {
    const church = byName.get(norm(name))!
    const block = BORRADOR[name]
    if (block === null) {
      noData.push([name, SIN_HORARIOS_NOTA[name] ?? ''])
      continue
    }
    const rows = parseChurch(name, block)
    rows.forEach((r, i) => {
      const cells = toSheetCells(r.row)
      const row = ws.addRow([name, cells.kind, cells.days, cells.frequency, cells.start, cells.end, cells.language, cells.precept, cells.byAppointment, cells.note, r.review, i === 0 ? church.scheduleText ?? '' : ''])
      row.getCell(5).numFmt = '@'
      row.getCell(6).numFmt = '@'
      row.alignment = { wrapText: true, vertical: 'top' }
      if (r.review) {
        row.getCell(11).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFF2B3' } }
        flagged++
      }
      if (i === 0) row.getCell(1).font = { bold: true }
      total++
    })
  }
  ws.autoFilter = { from: 'A1', to: `L${total + 1}` }
  // Listas desplegables
  const dv = (col: string, list: string) => {
    for (let r = 2; r <= total + 200; r++) ws.getCell(`${col}${r}`).dataValidation = { type: 'list', allowBlank: true, formulae: [`"${list}"`] }
  }
  dv('B', 'Misa,Confesión,Adoración Eucarística,Hora santa,Otro')
  dv('D', 'Todos,1.º,2.º,3.º,4.º,Último')
  dv('G', 'Español,Inglés,Bilingüe,Latín,Otro')
  dv('H', 'Sí')
  dv('I', 'Sí')

  // ---------- Sin horarios ----------
  const sh = wb.addWorksheet('Sin horarios')
  sh.columns = [{ header: 'Iglesia', width: 44 }, { header: 'Qué dice la fuente / pista', width: 100 }]
  sh.getRow(1).font = { bold: true }
  noData.forEach(([n, t]) => sh.addRow([n, t]).alignment = { wrapText: true, vertical: 'top' })

  // ---------- Texto original ----------
  const to = wb.addWorksheet('Texto original')
  to.columns = [{ header: 'Iglesia', width: 44 }, { header: 'Texto original de la diócesis', width: 140 }]
  to.getRow(1).font = { bold: true }
  res.docs.forEach((c) => to.addRow([c.name, c.scheduleText ?? '']).alignment = { wrapText: true, vertical: 'top' })

  const file = `${outDir}/Horarios_para_revisar.xlsx`
  await wb.xlsx.writeFile(file)
  console.log(`Escrito: ${file}`)
  console.log(`Iglesias con borrador: ${order.length - noData.length} · Sin horarios: ${noData.length} · Filas: ${total} · Marcadas para revisar: ${flagged}`)
  process.exit(0)
}
main().catch((e) => {
  console.error(e)
  process.exit(1)
})
