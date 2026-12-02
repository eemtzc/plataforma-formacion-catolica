import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

// payload-totp needs the pathname in a header to avoid a redirect loop in server components.
export function proxy(request: NextRequest) {
  const response = NextResponse.next()
  response.headers.append('x-pathname', request.nextUrl.pathname)
  return response
}
