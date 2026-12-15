/**
 * Importa las iglesias del Excel de la diócesis al panel.
 *
 *   pnpm exec tsx --env-file=.env scripts/import-iglesias.ts <archivo.xlsx>            (simulación: no escribe nada)
 *   pnpm exec tsx --env-file=.env scripts/import-iglesias.ts <archivo.xlsx> --apply    (crea las que faltan)
 *   ... --apply --update                                                               (además actualiza las existentes)
 *
 * - La clave de cada iglesia es su nombre (sin acentos ni mayúsculas).
 * - Sin --update, las iglesias que ya existen NO se tocan: solo se te muestra qué cambiaría.
 *   Así una edición hecha en el panel no se pierde al volver a importar.
 * - Con --update solo se sobrescriben los campos del Excel (tipo, zona, ciudad, dirección, CP, apartado,
 *   teléfono, párroco, vicarios, horarios y fuente). Notas internas, publicación y verificación no se tocan.
 */
import ExcelJS from 'exceljs'
import { getPayload } from 'payload'
import config from '../src/payload.config'
import { IMPORT_OWNED, mapChurchRow, norm, type ChurchData, type RawChurchRow } from '../src/lib/churchImport'

const file = process.argv[2]
const apply = process.argv.includes('--apply')
const update = process.argv.includes('--update')
const SHEET = 'Todas'

async function readSheet(path: string): Promise<{ rows: RawChurchRow[]; source: string }> {
  const wb = new ExcelJS.Workbook()
  await wb.xlsx.readFile(path)
  const ws = wb.getWorksheet(SHEET)
  if (!ws) throw new Error(`No encontré la hoja "${SHEET}". Hojas: ${wb.worksheets.map((w) => w.name).join(', ')}`)
  const text = (c: ExcelJS.Cell) => (c.value === null || c.value === undefined ? '' : typeof c.value === 'object' && 'text' in c.value ? String((c.value as any).text) : String(c.value))
  const headers: string[] = []
  ws.getRow(1).eachCell({ includeEmpty: true }, (c, i) => (headers[i] = text(c).trim()))
  const rows: RawChurchRow[] = []
  ws.eachRow((row, n) => {
    if (n === 1) return
    const r: RawChurchRow = {}
    headers.forEach((h, i) => h && (r[h] = text(row.getCell(i))))
    rows.push(r)
  })
  // Fuente: hoja "Fuente" (URL y fecha de consulta) si existe.
  let source = 'Excel de la diócesis'
  const fs = wb.getWorksheet('Fuente')
  if (fs) {
    const kv: Record<string, string> = {}
    fs.eachRow((row) => (kv[text(row.getCell(1)).trim()] = text(row.getCell(2)).trim()))
    source = `Página de la diócesis (${kv['Fuente'] ?? 'sin enlace'}), consultada el ${kv['Fecha de consulta'] ?? 'fecha sin dato'}`
  }
  return { rows, source }
}

async function main() {
  if (!file) throw new Error('Falta la ruta del archivo .xlsx')
  const { rows, source } = await readSheet(file)
  const payload = await getPayload({ config })

  const existing = await payload.find({ collection: 'churches', limit: 1000, depth: 0, pagination: false, overrideAccess: true })
  const byKey = new Map(existing.docs.map((d) => [norm(d.name), d]))

  const seen = new Set<string>()
  const toCreate: ChurchData[] = []
  const toUpdate: Array<{ id: number; name: string; changes: Record<string, [unknown, unknown]>; data: Partial<ChurchData> }> = []
  const warnings: string[] = []
  let unchanged = 0

  for (const raw of rows) {
    const mapped = mapChurchRow(raw, source)
    if (!mapped) continue
    const key = norm(mapped.data.name)
    if (seen.has(key)) {
      warnings.push(`[${mapped.data.name}] Nombre repetido en el Excel; se ignora la segunda fila.`)
      continue
    }
    seen.add(key)
    mapped.warnings.forEach((w) => warnings.push(`[${mapped.data.name}] ${w}`))

    const cur = byKey.get(key)
    if (!cur) {
      toCreate.push(mapped.data)
      continue
    }
    const changes: Record<string, [unknown, unknown]> = {}
    const patch: Record<string, unknown> = {}
    for (const f of IMPORT_OWNED) {
      const before = (cur as any)[f] ?? undefined
      const after = (mapped.data as any)[f] ?? undefined
      if (before !== after) {
        changes[f] = [before, after]
        patch[f] = after ?? null
      }
    }
    if (Object.keys(changes).length) toUpdate.push({ id: cur.id, name: cur.name, changes, data: patch as Partial<ChurchData> })
    else unchanged++
  }

  const missingInExcel = existing.docs.filter((d) => !seen.has(norm(d.name))).map((d) => d.name)

  console.log(`\nArchivo: ${file}\nFuente: ${source}\nFilas leídas: ${rows.length}`)
  console.log(`Nuevas: ${toCreate.length} · Con cambios: ${toUpdate.length} · Sin cambios: ${unchanged} · En el panel pero no en el Excel: ${missingInExcel.length}`)
  if (warnings.length) console.log('\nAvisos:\n' + warnings.map((w) => ' - ' + w).join('\n'))
  if (toUpdate.length) {
    console.log('\nCambios en iglesias existentes' + (update ? ' (SE APLICARÁN)' : ' (NO se aplican sin --update)') + ':')
    for (const u of toUpdate) console.log(` - ${u.name}: ${Object.keys(u.changes).join(', ')}`)
  }
  if (missingInExcel.length) console.log('\nEstán en el panel pero no en el Excel (no se borran):\n' + missingInExcel.map((n) => ' - ' + n).join('\n'))

  if (!apply) {
    console.log('\nSimulación: no se escribió nada. Agrega --apply para cargar.')
    process.exit(0)
  }
  for (const d of toCreate) await payload.create({ collection: 'churches', data: { ...d, published: true } as any })
  if (update) for (const u of toUpdate) await payload.update({ collection: 'churches', id: u.id, data: u.data as any })
  console.log(`\nListo. Creadas: ${toCreate.length}${update ? ` · Actualizadas: ${toUpdate.length}` : ''}.`)
  process.exit(0)
}
main().catch((e) => {
  console.error(e)
  process.exit(1)
})
