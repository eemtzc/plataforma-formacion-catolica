import type { Metadata } from 'next'

/** Dirección pública del sitio. En producción hay que definir NEXT_PUBLIC_SITE_URL; sin ella se usa localhost. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/+$/, '')
export const SITE_NAME = 'Hagamos Oración'

export const absolute = (path: string) => `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`

/** Metadatos de una página pública: título, descripción y dirección canónica. */
export function pageMeta(title: string, description: string, path: string, opts: { noindex?: boolean } = {}): Metadata {
  return {
    title: `${title} · ${SITE_NAME}`,
    description,
    alternates: { canonical: path },
    openGraph: { title: `${title} · ${SITE_NAME}`, description, url: path, siteName: SITE_NAME, type: 'website' },
    ...(opts.noindex ? { robots: { index: false, follow: false } } : {}),
  }
}

/** Recorta un texto a una descripción corta, sin cortar palabras. */
export function snippet(text: string | null | undefined, max = 160): string | undefined {
  const flat = (text ?? '').replace(/[#*_>`\[\]]/g, '').replace(/\s+/g, ' ').trim()
  if (!flat) return undefined
  if (flat.length <= max) return flat
  const cut = flat.slice(0, max)
  return cut.slice(0, Math.max(cut.lastIndexOf(' '), 60)).replace(/[,.;:]$/, '') + '…'
}
