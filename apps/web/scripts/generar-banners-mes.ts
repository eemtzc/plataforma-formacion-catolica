/**
 * Genera, como BORRADOR, los banners en estilo vitral de un mes a partir de "Celebraciones del día".
 * Toma las solemnidades y fiestas del mes (y memorias si hacen falta), máximo 5, y crea una imagen 16:9 por cada una
 * con el color litúrgico de la fecha. Quedan sin publicar, con inicio 10 días antes y retiro el día de la celebración.
 * Solo texto y formas: no usa imágenes de terceros.
 * Uso: pnpm exec tsx --env-file=.env scripts/generar-banners-mes.ts [AAAA-MM] [--apply] [--salida carpeta]
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import sharp from 'sharp'
import { getPayload } from 'payload'
import config from '../src/payload.config'
import { applyPrecedence, celebrationsOn, effectivePrecept } from '../src/lib/celebrations'
import { dayInfo } from '../src/lib/liturgia'
import { CELEBRATION_RANK_LABELS } from '../src/collections/Celebrations'

const MAX = 5
const PALETTE: Record<string, { a: string; b: string }> = {
  PURPLE: { a: '#69448e', b: '#3d2a5c' },
  ROSE: { a: '#b5527a', b: '#7d3553' },
  GREEN: { a: '#386b48', b: '#214530' },
  RED: { a: '#9d3039', b: '#661f26' },
  WHITE: { a: '#d9d3c4', b: '#8d8a80' },
}
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

function wrap(text: string, max: number): string[] {
  const lines: string[] = []
  let cur = ''
  for (const w of text.split(' ')) {
    if ((cur + ' ' + w).trim().length > max && cur) { lines.push(cur); cur = w } else cur = (cur + ' ' + w).trim()
  }
  if (cur) lines.push(cur)
  return lines
}

function svg(title: string, when: string, tag: string, colorKey: string, seed: number): Buffer {
  const p = PALETTE[colorKey] ?? PALETTE.GREEN
  const lines = wrap(title, 20).slice(0, 4)
  const size = lines.length > 2 ? 78 : 96
  const total = lines.length * size * 1.05
  const blockH = lines.length * size * 1.05 + 70 + (tag ? 70 : 0)
  const top = 450 - blockH / 2
  const y0 = top + size * 0.95
  const j = (n: number) => ((seed * 37 + n * 53) % 90) - 45 // variación para que cada banner sea distinto
  const text = lines.map((l, i) => `<text x="800" y="${y0 + i * size * 1.05}" font-size="${size}" font-weight="700">${esc(l)}</text>`).join('')
  const whenY = y0 + lines.length * size * 1.05 - size * 0.2 + 20
  const panelTop = top - 45
  const panelH = whenY + (tag ? 130 : 60) - panelTop
  const dy = 450 - (panelTop + panelH / 2) // centra el panel
  const panel = `<rect x="150" y="${panelTop + dy}" width="1300" height="${panelH}" fill="#0b1a2f" fill-opacity=".86" stroke="#d4b15a" stroke-width="4"/>`
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900" viewBox="0 0 1600 900">
  <rect width="1600" height="900" fill="#0b1a2f"/>
  <g stroke="#d4b15a" stroke-width="5" stroke-linejoin="round">
    <polygon points="0,0 ${620 + j(1)},0 ${340 + j(2)},${380 + j(3)}" fill="${p.a}"/>
    <polygon points="${620 + j(1)},0 1600,0 1600,${330 + j(4)} ${340 + j(2)},${380 + j(3)}" fill="#142d4e"/>
    <polygon points="0,0 ${340 + j(2)},${380 + j(3)} 0,${720 + j(5)}" fill="${p.b}" opacity=".85"/>
    <polygon points="0,${720 + j(5)} ${340 + j(2)},${380 + j(3)} ${760 + j(6)},900 0,900" fill="${p.a}" opacity=".75"/>
    <polygon points="1600,${330 + j(4)} 1600,900 ${1180 + j(7)},900" fill="${p.b}" opacity=".9"/>
    <polygon points="${1180 + j(7)},900 1600,${330 + j(4)} ${1000 + j(8)},${560 + j(9)}" fill="${p.a}" opacity=".55"/>
  </g>
  <rect x="40" y="40" width="1520" height="820" fill="none" stroke="#d4b15a" stroke-width="3"/>
  ${panel}
  <g transform="translate(0 ${dy})" text-anchor="middle" font-family="Cormorant Garamond, Georgia, serif" fill="#f8f5ee">
    ${text}
    <text x="800" y="${whenY + 30}" font-size="46" fill="#d4b15a">${esc(when)}</text>
    ${tag ? `<text x="800" y="${whenY + 100}" font-size="40" font-weight="700" fill="#f8f5ee">${esc(tag)}</text>` : ''}
  </g>
</svg>`)
}

const args = process.argv.slice(2)
const apply = args.includes('--apply')
const outIdx = args.indexOf('--salida')
const outDir = outIdx >= 0 ? args[outIdx + 1] : null
const ym = args.find((a) => /^\d{4}-\d{2}$/.test(a)) ?? (() => { const d = new Date(); d.setUTCMonth(d.getUTCMonth() + 1); return d.toISOString().slice(0, 7) })()
const [year, month] = ym.split('-').map(Number)

const payload = await getPayload({ config: await config })
const days = new Date(Date.UTC(year, month, 0)).getUTCDate()
type Pick = { date: string; title: string; rank: string; precept: boolean; color: string }
const all: Pick[] = []
for (let d = 1; d <= days; d++) {
  const date = `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`
  const info = dayInfo(date)
  for (const c of applyPrecedence(date, await celebrationsOn(payload, date), info.season)) {
    all.push({ date, title: c.title, rank: c.rank, precept: effectivePrecept(c, date), color: info.color ?? 'GREEN' })
  }
}
const weight: Record<string, number> = { SOLEMNITY: 0, FEAST: 1, MEMORIAL: 2, OPTIONAL_MEMORIAL: 3, OTHER: 3 }
const top = all.filter((p) => weight[p.rank] <= 1)
const chosen = (top.length >= 2 ? top : [...top, ...all.filter((p) => p.rank === 'MEMORIAL')]).sort((a, b) => weight[a.rank] - weight[b.rank] || a.date.localeCompare(b.date)).slice(0, MAX).sort((a, b) => a.date.localeCompare(b.date))

console.log(`${MESES[month - 1]} ${year}: ${all.length} celebraciones, ${chosen.length} banners`)
if (outDir) mkdirSync(outDir, { recursive: true })
let n = 0
for (const p of chosen) {
  n++
  const [, , dd] = p.date.split('-').map(Number)
  const dow = DIAS[new Date(`${p.date}T00:00:00Z`).getUTCDay()]
  const when = `${dow} ${dd} de ${MESES[month - 1]}`
  const tag = p.precept ? 'Misa de precepto' : CELEBRATION_RANK_LABELS[p.rank as keyof typeof CELEBRATION_RANK_LABELS]
  const title = `AUTO ${p.date}: ${p.title}`
  console.log(`- ${p.date} · ${p.rank} · ${p.title}${p.precept ? ' · precepto' : ''}`)
  const png = await sharp(svg(p.title, when, tag, p.color, n)).png().toBuffer()
  if (outDir) writeFileSync(`${outDir}/${p.date}.png`, png)
  if (!apply) continue
  const exists = await payload.find({ collection: 'banners', where: { title: { equals: title } }, limit: 1, overrideAccess: true })
  if (exists.totalDocs > 0) { console.log('  ya existe'); continue }
  const media = await payload.create({
    collection: 'media',
    overrideAccess: true,
    data: { alt: `${p.title}, ${when}`, credit: 'Diseño interno de Hagamos Oración (texto y formas, sin imágenes de terceros)', license: 'Propia' },
    file: { data: png, mimetype: 'image/png', name: `banner-${p.date}.png`, size: png.length },
  })
  const start = new Date(Date.parse(`${p.date}T00:00:00Z`) - 10 * 864e5).toISOString().slice(0, 10)
  const monthStart = `${year}-${String(month).padStart(2, '0')}-01`
  await payload.create({
    collection: 'banners',
    overrideAccess: true,
    data: { title, image: media.id, startDate: `${start < monthStart ? monthStart : start}T12:00:00.000Z`, endDate: `${p.date}T12:00:00.000Z`, order: n * 10, published: false },
  })
}
process.exit(0)
