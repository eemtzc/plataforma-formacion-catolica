import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { createLimiter } from '@/lib/rateLimit'

// Inicio de sesión, verificación del segundo factor y recuperación de contraseña: 20 intentos por minuto y por IP.
const authLimiter = createLimiter(20, 60_000)
// Búsqueda del sitio: 40 por minuto y por IP (cada búsqueda consulta la base de datos).
const searchLimiter = createLimiter(40, 60_000)

function clientIp(request: NextRequest): string {
  return request.headers.get('cf-connecting-ip') ?? request.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? 'local'
}

function tooMany(retryAfter: number) {
  return new NextResponse('Demasiadas solicitudes. Intenta de nuevo en un momento.', {
    status: 429,
    headers: { 'Retry-After': String(retryAfter), 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
  })
}

// payload-totp needs the pathname in a header to avoid a redirect loop in server components.
export function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl

  if (request.method === 'POST' && pathname.startsWith('/api/users/')) {
    const r = authLimiter(`auth:${clientIp(request)}`)
    if (!r.ok) return tooMany(r.retryAfter)
  } else if (pathname === '/buscar' && searchParams.has('q')) {
    const r = searchLimiter(`search:${clientIp(request)}`)
    if (!r.ok) return tooMany(r.retryAfter)
  }

  const response = NextResponse.next()
  response.headers.append('x-pathname', pathname)
  return response
}
