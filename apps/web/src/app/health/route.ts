import { getPayload } from 'payload'
import config from '@/payload.config'

export const dynamic = 'force-dynamic'

/**
 * Comprobación de salud para el monitoreo: responde 200 si la app y la base de datos funcionan, 503 si no.
 * No expone versiones, rutas ni datos; solo el estado.
 */
export async function GET() {
  const headers = { 'Cache-Control': 'no-store' }
  try {
    const payload = await getPayload({ config: await config })
    await payload.count({ collection: 'users', overrideAccess: true })
    return Response.json({ status: 'ok', db: 'ok', time: new Date().toISOString() }, { headers })
  } catch {
    return Response.json({ status: 'error', db: 'error', time: new Date().toISOString() }, { status: 503, headers })
  }
}
