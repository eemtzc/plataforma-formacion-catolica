import { getPayload } from 'payload'
import config from '../src/payload.config'

const prefijo = process.argv[2] ?? 'AUTO 2027-01'
const payload = await getPayload({ config })
const r = await payload.find({
  collection: 'banners',
  where: { title: { like: prefijo } },
  limit: 50,
  depth: 0,
  overrideAccess: true,
})
for (const b of r.docs) {
  await payload.update({ collection: 'banners', id: b.id, data: { published: true }, overrideAccess: true })
  console.log('publicado:', b.title)
}
console.log(`total: ${r.docs.length}`)
process.exit(0)
