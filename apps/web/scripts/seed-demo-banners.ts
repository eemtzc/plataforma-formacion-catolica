/**
 * Carga 3 anuncios de EJEMPLO para ver el carrusel. Solo para desarrollo local.
 * Los textos no son anuncios reales. Bórralos en el panel antes de publicar.
 * Uso: pnpm exec tsx --env-file=.env scripts/seed-demo-banners.ts
 */
import sharp from 'sharp'
import { getPayload } from 'payload'
import config from '../src/payload.config'

const COLORS = [
  { bg: '#142d4e', a: '#69448e', b: '#1f4a7a' },
  { bg: '#0b1a2f', a: '#386b48', b: '#142d4e' },
  { bg: '#142d4e', a: '#9d3039', b: '#b89b5e' },
]

const svg = (i: number) => {
  const c = COLORS[i]
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900" viewBox="0 0 1600 900">
  <rect width="1600" height="900" fill="${c.bg}"/>
  <g stroke="#d4b15a" stroke-width="5" stroke-linejoin="round">
    <polygon points="0,0 620,0 340,380" fill="${c.a}"/>
    <polygon points="620,0 1600,0 1600,330 340,380" fill="${c.b}" opacity=".85"/>
    <polygon points="0,0 340,380 0,720" fill="${c.b}" opacity=".6"/>
    <polygon points="0,720 340,380 760,900 0,900" fill="${c.a}" opacity=".7"/>
    <polygon points="1600,330 1600,900 1180,900" fill="${c.a}" opacity=".8"/>
  </g>
  <g text-anchor="middle" font-family="Georgia, serif" fill="#f8f5ee">
    <text x="800" y="400" font-size="92" font-weight="700">Anuncio de ejemplo ${i + 1}</text>
    <text x="800" y="500" font-size="44" fill="#d4b15a">Aquí va el anuncio del mes</text>
  </g>
</svg>`)
}

async function main() {
  const payload = await getPayload({ config })
  const today = new Date()
  const iso = (d: Date) => d.toISOString().slice(0, 10)
  const start = new Date(today.getTime() - 3 * 86_400_000)
  const end = new Date(today.getTime() + 30 * 86_400_000)

  for (let i = 0; i < 3; i++) {
    const title = `EJEMPLO ${i + 1}: anuncio de prueba`
    const exists = await payload.find({ collection: 'banners', where: { title: { equals: title } }, limit: 1 })
    if (exists.totalDocs > 0) {
      console.log('ya existe:', title)
      continue
    }
    const png = await sharp(svg(i)).png().toBuffer()
    const media = await payload.create({
      collection: 'media',
      data: { alt: `Anuncio de ejemplo ${i + 1}`, credit: 'Ilustración de ejemplo, diseño interno', license: 'Solo de ejemplo; no publicar' },
      file: { data: png, mimetype: 'image/png', name: `ejemplo-anuncio-${i + 1}.png`, size: png.length },
    })
    await payload.create({
      collection: 'banners',
      data: { title, image: media.id, startDate: `${iso(start)}T12:00:00.000Z`, endDate: `${iso(end)}T12:00:00.000Z`, order: (i + 1) * 10, published: true },
    })
    console.log('creado:', title)
  }
  process.exit(0)
}
main()
