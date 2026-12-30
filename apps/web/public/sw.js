/* Service worker de Hagamos Oración.
 * - Las páginas públicas visitadas (y las oraciones, que se guardan de antemano) se pueden abrir sin conexión.
 * - Con conexión siempre se pide primero a la red, para ver lo más reciente.
 * - El panel (/admin) y la API nunca se guardan. */
const VERSION = 'v6'
const PAGES = `ho-pages-${VERSION}`
const ASSETS = `ho-assets-${VERSION}`
const SHELL = ['/', '/offline', '/oraciones']
const CACHEABLE_PAGE = /^\/($|oraciones|formacion|parroquias|glosario)/

/* Respuesta guardada, sin encabezados que provocarían una nueva petición a la red (Critical-CH de Payload)
 * ni los de compresión (el cuerpo ya viene descomprimido). */
function limpia(res) {
  const h = new Headers(res.headers)
  for (const k of ['critical-ch', 'accept-ch', 'content-encoding', 'content-length']) h.delete(k)
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers: h })
}

/* Guarda una página y los archivos (scripts, estilos, imágenes) que necesita para abrirse sin conexión. */
async function cachePage(url, res) {
  const pages = await caches.open(PAGES)
  const copy = res ? res.clone() : await fetch(url)
  if (!copy.ok) return
  await pages.put(url, copy.clone())
  const html = await copy.text()
  // Los scripts aparecen como "/_next/static/..." en las etiquetas y como "static/chunks/..." dentro de los datos de la página.
  const found = new Set([
    ...(html.match(/static\/(?:chunks|css|media)\/[^"'\\\s<>,\]]+/g) || []).map((m) => '/_next/' + m),
    ...(html.match(/\/_next\/image\?[^"'\\\s<>]+/g) || []).map((u) => u.replace(/&amp;/g, '&')),
  ])
  const assets = await caches.open(ASSETS)
  await Promise.allSettled([...found].map(async (u) => { if (!(await assets.match(u))) await assets.add(u) }))
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    Promise.allSettled(SHELL.map((u) => cachePage(u))).then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const k of await caches.keys()) if (![PAGES, ASSETS].includes(k)) await caches.delete(k)
      await self.clients.claim()
      // Oraciones clave disponibles sin conexión: se guardan todas las publicadas.
      try {
        const urls = await (await fetch('/pwa/precache', { cache: 'no-store' })).json()
        await Promise.allSettled(urls.map((u) => cachePage(u)))
      } catch (_) { /* sin conexión: se intenta en la siguiente activación */ }
    })(),
  )
})

self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  if (url.origin !== self.location.origin) return
  const path = url.pathname
  if (path.startsWith('/admin') || (path.startsWith('/api') && !path.startsWith('/api/media/file')) || path.startsWith('/pwa')) return

  // Archivos que no cambian: primero la copia guardada.
  if (path.startsWith('/_next/static') || path.startsWith('/icons') || path.startsWith('/_next/image') || path.startsWith('/api/media/file')) {
    event.respondWith(
      caches.open(ASSETS).then(async (c) => {
        const hit = await c.match(req)
        if (hit) return hit
        const res = await fetch(req)
        if (res.ok) c.put(req, res.clone())
        return res
      }),
    )
    return
  }

  // Páginas: primero la red; si falla, la copia guardada; si no hay, la página sin conexión.
  if (req.mode === 'navigate') {
    event.respondWith(
      (async () => {
        try {
          const res = await fetch(req)
          if (res.ok && CACHEABLE_PAGE.test(path) && !url.search) event.waitUntil(cachePage(req, res))
          return res
        } catch (_) {
          const hit = await caches.match(req, { ignoreSearch: true, ignoreVary: true })
          const off = hit ? null : await caches.match('/offline', { ignoreVary: true })
          const guardada = hit || off
          if (guardada) return limpia(guardada)
          return new Response('Sin conexión', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
        }
      })(),
    )
  }
})
