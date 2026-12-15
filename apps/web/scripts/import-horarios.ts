/**
 * Carga al panel los horarios de la hoja "Horarios_para_revisar.xlsx" (hoja "Horarios").
 *
 *   pnpm exec tsx --env-file=.env scripts/import-horarios.ts <archivo.xlsx>           (simulación: no escribe nada)
 *   pnpm exec tsx --env-file=.env scripts/import-horarios.ts <archivo.xlsx> --apply   (carga)
 *
 * Reglas:
 *  - Solo se cargan las filas con la columna "Revisar" VACÍA (las aprobadas). Las demás se listan y se saltan.
 *  - Para cada iglesia con al menos una fila aprobada, sus horarios estructurados se REEMPLAZAN por los de la hoja.
 *    Las iglesias que no aparecen, o que solo tienen filas pendientes, no se tocan.
 *  - Si hay un error en alguna fila (día, hora o tipo mal escritos, iglesia que no existe), NO se carga nada y se listan todos los errores.
 */
import ExcelJS from 'exceljs'
import { getPayload } from 'payload'
import config from '../src/payload.config'
import { norm } from '../src/lib/churchImport'
import { fromSheetRow, rowKey, SheetError, toPayloadRow, type ScheduleRow, type SheetRowRaw } from '../src/lib/horarios'

const file = process.argv[2]
const apply = process.argv.includes('--apply')

const cellText = (c: ExcelJS.Cell): string => {
  const v = c.value
  if (v === null || v === undefined) return ''
  if (typeof v === 'object' && !(v instanceof Date)) {
    if ('richText' in v) return (v as any).richText.map((t: any) => t.text).join('')
    if ('text' in v) return String((v as any).text)
    if ('result' in v) return String((v as any).result ?? '')
  }
  return v instanceof Date ? v.toISOString() : String(v)
}
const cellRaw = (c: ExcelJS.Cell): unknown => {
  const v = c.value
  if (v === null || v === undefined) return ''
  if (typeof v === 'object' && !(v instanceof Date)) return cellText(c)
  return v
}

async function main() {
  if (!file) throw new Error('Falta la ruta del archivo .xlsx')
  const wb = new ExcelJS.Workbook()
  await wb.xlsx.readFile(file)
  const ws = wb.getWorksheet('Horarios')
  if (!ws) throw new Error(`No encontré la hoja "Horarios". Hojas: ${wb.worksheets.map((w) => w.name).join(', ')}`)

  const payload = await getPayload({ config })
  const churches = await payload.find({ collection: 'churches', limit: 1000, pagination: false, depth: 0, overrideAccess: true })
  const byName = new Map(churches.docs.map((c) => [norm(c.name), c]))

  const errors: string[] = []
  const pending: string[] = []
  const approved = new Map<number, { name: string; rows: ScheduleRow[] }>()
  let read = 0

  ws.eachRow((row, n) => {
    if (n === 1) return
    const name = cellText(row.getCell(1)).trim()
    if (!name) return
    read++
    const raw: SheetRowRaw = {
      church: name,
      kind: cellText(row.getCell(2)),
      days: cellText(row.getCell(3)),
      frequency: cellText(row.getCell(4)),
      start: cellRaw(row.getCell(5)),
      end: cellRaw(row.getCell(6)),
      language: cellText(row.getCell(7)),
      precept: cellText(row.getCell(8)),
      byAppointment: cellText(row.getCell(9)),
      note: cellText(row.getCell(10)),
      review: cellText(row.getCell(11)).trim(),
    }
    const church = byName.get(norm(name))
    if (!church) return void errors.push(`Fila ${n}: la iglesia "${name}" no existe en el panel (revisa que el nombre sea idéntico).`)
    let parsed: ScheduleRow
    try {
      parsed = fromSheetRow(raw)
    } catch (e) {
      if (e instanceof SheetError) return void errors.push(`Fila ${n} (${name}): ${e.message}`)
      throw e
    }
    if (raw.review) return void pending.push(`Fila ${n} (${name}): ${raw.review}`)
    const entry = approved.get(church.id) ?? { name: church.name, rows: [] }
    entry.rows.push(parsed)
    approved.set(church.id, entry)
  })

  console.log(`\nArchivo: ${file}\nFilas leídas: ${read} · Aprobadas: ${[...approved.values()].reduce((a, c) => a + c.rows.length, 0)} · Pendientes de revisar: ${pending.length} · Errores: ${errors.length}`)
  if (errors.length) {
    console.log('\nERRORES (corrígelos en la hoja; no se cargó nada):\n' + errors.map((e) => ' - ' + e).join('\n'))
    process.exit(1)
  }

  const changes: Array<{ id: number; name: string; before: number; after: number; rows: ScheduleRow[] }> = []
  let same = 0
  for (const [id, entry] of approved) {
    const cur = churches.docs.find((c) => c.id === id)!
    const before = (cur.schedules ?? []).map((s) => rowKey({ kind: s.kind, days: (s.days ?? []) as any, frequency: (s.frequency ?? 'ALL') as any, startTime: s.startTime ?? undefined, endTime: s.endTime ?? undefined, language: (s.language ?? undefined) as any, precept: Boolean(s.precept), byAppointment: Boolean(s.byAppointment), note: s.note ?? undefined })).sort()
    const after = entry.rows.map(rowKey).sort()
    if (JSON.stringify(before) === JSON.stringify(after)) same++
    else changes.push({ id, name: entry.name, before: before.length, after: after.length, rows: entry.rows })
  }

  console.log(`\nIglesias con horarios aprobados: ${approved.size} · con cambios: ${changes.length} · sin cambios: ${same}`)
  for (const c of changes) console.log(` - ${c.name}: ${c.before} -> ${c.after} horarios`)
  if (pending.length) console.log(`\nFilas SALTADAS por tener texto en "Revisar" (${pending.length}):\n` + pending.slice(0, 15).map((p) => ' - ' + p).join('\n') + (pending.length > 15 ? `\n ... y ${pending.length - 15} más` : ''))

  if (!apply) {
    console.log('\nSimulación: no se escribió nada. Agrega --apply para cargar.')
    process.exit(0)
  }
  for (const c of changes) await payload.update({ collection: 'churches', id: c.id, data: { schedules: c.rows.map(toPayloadRow) as any } })
  console.log(`\nListo. Iglesias actualizadas: ${changes.length}.`)
  process.exit(0)
}
main().catch((e) => {
  console.error(e)
  process.exit(1)
})
