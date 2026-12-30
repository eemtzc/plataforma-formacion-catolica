/**
 * Limitador de peticiones en memoria: ventana fija por clave (por ejemplo IP + tipo de ruta).
 * Es una segunda línea de defensa dentro de la app; la primera debe ser Cloudflare. Los contadores
 * se reinician al reiniciar la app y no se comparten entre procesos.
 */
export type LimitResult = { ok: boolean; remaining: number; retryAfter: number }

export function createLimiter(limit: number, windowMs: number) {
  const hits = new Map<string, { count: number; reset: number }>()
  return (key: string, now = Date.now()): LimitResult => {
    if (hits.size > 5000) for (const [k, v] of hits) if (v.reset <= now) hits.delete(k)
    const cur = hits.get(key)
    if (!cur || cur.reset <= now) {
      hits.set(key, { count: 1, reset: now + windowMs })
      return { ok: true, remaining: limit - 1, retryAfter: 0 }
    }
    cur.count++
    const retryAfter = Math.max(1, Math.ceil((cur.reset - now) / 1000))
    return cur.count > limit ? { ok: false, remaining: 0, retryAfter } : { ok: true, remaining: limit - cur.count, retryAfter: 0 }
  }
}
