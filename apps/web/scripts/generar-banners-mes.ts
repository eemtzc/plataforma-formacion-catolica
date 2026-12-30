/**
 * Genera, como BORRADOR, los banners en estilo vitral de un mes a partir de "Celebraciones del día".
 * Toma las solemnidades y fiestas del mes (y memorias si hacen falta), máximo 5, y crea una imagen 16:9 por cada una
 * con el color litúrgico de la fecha. Quedan sin publicar, con inicio 10 días antes y retiro el día de la celebración.
 * Sin fondo: solo texto y formas. Con scripts/datos/fondos-banners.json (MM-DD -> obra de dominio público) usa la pintura de fondo.
 * --reemplazar cambia la imagen de un banner que ya existe.
 * Uso: pnpm exec tsx --env-file=.env scripts/generar-banners-mes.ts [AAAA-MM] [--apply] [--salida carpeta]
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import sharp from 'sharp'
import { getPayload } from 'payload'
import config from '../src/payload.config'
import { applyPrecedence, celebrationsOn, effectivePrecept } from '../src/lib/celebrations'
import { dayInfo } from '../src/lib/liturgia'
import { CELEBRATION_RANK_LABELS } from '../src/collections/Celebrations'

const MAX = 5
type Fondo = { archivo: string; posicion: string; zoom?: number; ajuste?: 'contain'; circulo?: boolean; obra: string; autor: string; commons: string }
const FONDOS_JSON = new URL('./datos/fondos-banners.json', import.meta.url)
const FONDOS: Record<string, Fondo> = existsSync(FONDOS_JSON) ? JSON.parse(readFileSync(FONDOS_JSON, 'utf8')) : {}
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

/** Con pintura de fondo: panel compacto en la esquina inferior izquierda para que se aprecie la obra. */
function svgCompacto(title: string, when: string, tag: string, colorKey: string): Buffer {
  const p = PALETTE[colorKey] ?? PALETTE.GREEN
  const lines = wrap(title, 19).slice(0, 3)
  const size = 56
  const lh = size * 1.1
  const pad = 34
  const W = 620
  const H = pad + lines.length * lh + 22 + 36 + (tag ? 44 : 0) + pad - 8
  const x = 80
  const y = 820 - H
  const t0 = y + pad + size * 0.8
  const text = lines.map((l, i) => `<text x="${x + W / 2}" y="${t0 + i * lh}" font-size="${size}" font-weight="700" text-anchor="middle">${esc(l)}</text>`).join('')
  const wy = t0 + (lines.length - 1) * lh + 52
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900" viewBox="0 0 1600 900">
  <rect x="0" y="876" width="1600" height="24" fill="${p.a}"/>
  <rect x="40" y="40" width="1520" height="820" fill="none" stroke="#d4b15a" stroke-width="3"/>
  <rect x="${x}" y="${y}" width="${W}" height="${H}" fill="#0b1a2f" fill-opacity=".88" stroke="#d4b15a" stroke-width="3"/>
  <g font-family="Cormorant Garamond, Georgia, serif" fill="#f8f5ee">
    ${text}
    <text x="${x + pad}" y="${wy}" font-size="34" fill="#d4b15a">${esc(when)}</text>
    ${tag ? `<text x="${x + pad}" y="${wy + 44}" font-size="30" font-weight="700">${esc(tag)}</text>` : ''}
  </g>
</svg>`)
}

function svg(title: string, when: string, tag: string, colorKey: string, seed: number, conFondo = false): Buffer {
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
  const panel = `<rect x="150" y="${panelTop + dy}" width="1300" height="${panelH}" fill="#0b1a2f" fill-opacity="${conFondo ? '.74' : '.86'}" stroke="#d4b15a" stroke-width="4"/>`
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900" viewBox="0 0 1600 900">
  ${conFondo ? `<rect x="0" y="876" width="1600" height="24" fill="${p.a}"/>` : '<rect width="1600" height="900" fill="#0b1a2f"/>'}
  <g stroke="#d4b15a" stroke-width="5" stroke-linejoin="round" ${conFondo ? 'display="none"' : ''}>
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

/** La obra completa, sin recortar, alineada a la derecha dentro del marco dorado, con un filete dorado. */
async function enmarcada(path: string, circulo = false): Promise<{ input: Buffer; left: number; top: number }> {
  if (circulo) {
    const d = 774
    const base = await sharp(path).resize(d, d, { fit: 'cover' }).toBuffer()
    const r = d / 2
    const mask = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${d}" height="${d}"><circle cx="${r}" cy="${r}" r="${r - 8}" fill="#fff"/></svg>`)
    const ring = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${d}" height="${d}"><circle cx="${r}" cy="${r}" r="${r - 8}" fill="none" stroke="#d4b15a" stroke-width="5"/></svg>`)
    const recortada = await sharp(base).ensureAlpha().composite([{ input: mask, blend: 'dest-in' }]).png().toBuffer()
    const out = await sharp(recortada).composite([{ input: ring }]).png().toBuffer()
    return { input: out, left: 1540 - d, top: 60 }
  }
  const img = await sharp(path).resize({ height: 774 }).extend({ top: 3, bottom: 3, left: 3, right: 3, background: '#d4b15a' }).png().toBuffer()
  const { width = 0 } = await sharp(img).metadata()
  return { input: img, left: 1540 - width, top: 60 }
}

async function recortar(path: string, zoom: number): Promise<Buffer> {
  const img = sharp(path)
  if (zoom <= 1) return img.toBuffer()
  const { width = 0, height = 0 } = await img.metadata()
  const w = Math.round(width / zoom), h = Math.round(height / zoom)
  return img.extract({ left: Math.round((width - w) / 2), top: Math.round((height - h) / 2), width: w, height: h }).toBuffer()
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
  const fondo = FONDOS[p.date.slice(5)]
  const capa = fondo ? svgCompacto(p.title, when, tag, p.color) : svg(p.title, when, tag, p.color, n)
  const ruta = fondo ? new URL(`./datos/fondos/${fondo.archivo}`, import.meta.url).pathname : ''
  const png = fondo
    ? fondo.ajuste === 'contain'
      ? await sharp(
          await sharp(await recortar(ruta, fondo.zoom ?? 1)).resize(1600, 900, { fit: 'cover', position: fondo.posicion }).blur(28).modulate({ brightness: 0.55 }).png().toBuffer(),
        )
          .composite([await enmarcada(ruta, fondo.circulo), { input: capa }].map((c, i) => (i === 0 ? (c as { input: Buffer; left: number; top: number }) : (c as { input: Buffer }))))
          .png()
          .toBuffer()
      : await sharp(await recortar(ruta, fondo.zoom ?? 1))
          .resize(1600, 900, { fit: 'cover', position: fondo.posicion })
          .modulate({ brightness: 0.95 })
          .composite([{ input: capa }])
          .png()
          .toBuffer()
    : await sharp(capa).png().toBuffer()
  if (outDir) writeFileSync(`${outDir}/${p.date}.png`, png)
  if (!apply) continue
  const exists = await payload.find({ collection: 'banners', where: { title: { equals: title } }, limit: 1, overrideAccess: true })
  if (exists.totalDocs > 0 && !(fondo && args.includes('--reemplazar'))) { console.log('  ya existe'); continue }
  const media = await payload.create({
    collection: 'media',
    overrideAccess: true,
    data: fondo
      ? { alt: `${p.title}, ${when}. Fondo: ${fondo.obra}, de ${fondo.autor}`, credit: `Fondo: «${fondo.obra}», ${fondo.autor}, vía Wikimedia Commons (${fondo.commons}). Banner: diseño interno de Hagamos Oración`, license: 'Dominio público' }
      : { alt: `${p.title}, ${when}`, credit: 'Diseño interno de Hagamos Oración (texto y formas, sin imágenes de terceros)', license: 'Propia' },
    file: { data: png, mimetype: 'image/png', name: `banner-${p.date}${fondo ? '-fondo' : ''}.png`, size: png.length },
  })
  if (exists.totalDocs > 0) {
    await payload.update({ collection: 'banners', id: exists.docs[0].id, data: { image: media.id }, overrideAccess: true })
    console.log('  imagen reemplazada')
    continue
  }
  const start = new Date(Date.parse(`${p.date}T00:00:00Z`) - 10 * 864e5).toISOString().slice(0, 10)
  const monthStart = `${year}-${String(month).padStart(2, '0')}-01`
  await payload.create({
    collection: 'banners',
    overrideAccess: true,
    data: { title, image: media.id, startDate: `${start < monthStart ? monthStart : start}T12:00:00.000Z`, endDate: `${p.date}T12:00:00.000Z`, order: n * 10, published: false },
  })
}
process.exit(0)
