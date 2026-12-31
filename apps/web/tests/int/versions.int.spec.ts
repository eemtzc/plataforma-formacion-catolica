// @vitest-environment node
// Historial de versiones con roles reales y permisos activados (overrideAccess: false).
// La prueba de editorial.int.spec.ts restaura como sistema; esta comprueba quién puede
// leer y restaurar, y que restaurar no se salte el flujo de aprobación.
import { getPayload, type Payload } from 'payload'
import config from '@/payload.config'
import { describe, it, beforeAll, afterAll, expect } from 'vitest'

let payload: Payload
const ids: { users: string[]; articles: string[] } = { users: [], articles: [] }
const suffix = Date.now()
let n = 0

async function mkUser(role: string) {
  const u = await payload.create({
    collection: 'users',
    data: { email: `${role}-${suffix}-${n++}@versiones.test`, password: 'spike-Test-1234!', role },
  })
  ids.users.push(String(u.id))
  return { ...u, collection: 'users' as const }
}

beforeAll(async () => {
  payload = await getPayload({ config })
})

afterAll(async () => {
  for (const id of ids.articles) await payload.delete({ collection: 'articles', id }).catch(() => {})
  for (const id of ids.users) await payload.delete({ collection: 'users', id }).catch(() => {})
})

/** Lleva un artículo por todo el flujo hasta PUBLISHED, con cada rol que le corresponde. */
async function articuloPublicado() {
  const admin = await mkUser('admin')
  const reviewer = await mkUser('reviewer')
  const a = await payload.create({
    collection: 'articles', user: admin, overrideAccess: false,
    data: { title: 'Version 1', slug: `v-${suffix}-${n++}`, doctrinalClassification: 'DOCTRINE', aiAssisted: false },
  })
  ids.articles.push(String(a.id))
  const mover = (user: typeof admin, data: Record<string, unknown>) =>
    payload.update({ collection: 'articles', id: a.id, user, overrideAccess: false, data })
  await mover(admin, { title: 'Version 2', status: 'IN_REVIEW' })
  await mover(reviewer, { status: 'APPROVED', reviewer: reviewer.id })
  await mover(admin, { title: 'Version 3', status: 'PUBLISHED' })
  return { admin, reviewer, id: a.id, mover }
}

// Se ordena por updatedAt: al restaurar, Payload conserva el createdAt de la versión original y
// registra el momento real de la restauración en updatedAt.
const versiones = (id: number | string) =>
  payload.findVersions({ collection: 'articles', where: { parent: { equals: id } }, sort: 'updatedAt', limit: 50 })

describe('historial de versiones con roles y permisos', () => {
  it('guarda una versión por cada cambio, con su estado, en orden', async () => {
    const { id } = await articuloPublicado()
    const v = await versiones(id)
    expect(v.docs.map((d) => d.version.status)).toEqual(['DRAFT', 'IN_REVIEW', 'APPROVED', 'PUBLISHED'])
    expect(v.docs.map((d) => d.version.title)).toEqual(['Version 1', 'Version 2', 'Version 2', 'Version 3'])
  })

  it('el público no puede leer el historial', async () => {
    const { id } = await articuloPublicado()
    await expect(
      payload.findVersions({ collection: 'articles', where: { parent: { equals: id } }, overrideAccess: false }),
    ).rejects.toThrow()
  })

  it('el público no puede restaurar una versión', async () => {
    const { id } = await articuloPublicado()
    const v = await versiones(id)
    await expect(
      payload.restoreVersion({ collection: 'articles', id: v.docs[0].id, overrideAccess: false }),
    ).rejects.toThrow()
    const ahora = await payload.findByID({ collection: 'articles', id })
    expect(ahora.title).toBe('Version 3')
  })

  it('un autor no puede volver a publicar un artículo restaurando una versión PUBLISHED', async () => {
    const { admin, id, mover } = await articuloPublicado()
    await mover(admin, { status: 'ARCHIVED' })
    const v = await versiones(id)
    const publicada = v.docs.find((d) => d.version.status === 'PUBLISHED')!
    const author = await mkUser('author')
    await expect(
      payload.restoreVersion({ collection: 'articles', id: publicada.id, user: author, overrideAccess: false }),
    ).rejects.toThrow()
    const ahora = await payload.findByID({ collection: 'articles', id })
    expect(ahora.status).toBe('ARCHIVED') // sigue fuera del sitio público
  })

  it('un revisor tampoco puede publicar restaurando una versión PUBLISHED', async () => {
    const { admin, reviewer, id, mover } = await articuloPublicado()
    await mover(admin, { status: 'ARCHIVED' })
    const v = await versiones(id)
    const publicada = v.docs.find((d) => d.version.status === 'PUBLISHED')!
    await expect(
      payload.restoreVersion({ collection: 'articles', id: publicada.id, user: reviewer, overrideAccess: false }),
    ).rejects.toThrow()
    expect((await payload.findByID({ collection: 'articles', id })).status).toBe('ARCHIVED')
  })

  it('un administrador sí puede restaurar, el historial crece y no se borra nada', async () => {
    const { admin, id } = await articuloPublicado()
    const antes = await versiones(id)
    const primera = antes.docs[0]
    await payload.restoreVersion({ collection: 'articles', id: primera.id, user: admin, overrideAccess: false })
    const ahora = await payload.findByID({ collection: 'articles', id })
    expect(ahora.title).toBe('Version 1')
    const despues = await versiones(id)
    expect(despues.totalDocs).toBe(antes.totalDocs + 1)
    // las versiones anteriores siguen intactas y la restauración quedó al final, como la más reciente
    expect(despues.docs.slice(0, antes.totalDocs).map((d) => d.id)).toEqual(antes.docs.map((d) => d.id))
    expect(despues.docs.at(-1)!.version.title).toBe('Version 1')
  })

  it('restaurar una versión antigua devuelve también su estado: un artículo publicado deja de ser público', async () => {
    const { admin, id } = await articuloPublicado()
    expect((await payload.findByID({ collection: 'articles', id, overrideAccess: false })).status).toBe('PUBLISHED')
    const v = await versiones(id)
    await payload.restoreVersion({ collection: 'articles', id: v.docs[0].id, user: admin, overrideAccess: false })
    const publico = await payload.find({
      collection: 'articles', where: { id: { equals: id } }, overrideAccess: false,
    })
    expect(publico.totalDocs).toBe(0) // la versión 1 era DRAFT
  })
})
