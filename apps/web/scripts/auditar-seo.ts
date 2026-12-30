/**
 * Revisa lo básico de SEO y que la consola (incluida la política CSP) no muestre errores de las páginas públicas: título, descripción, canónica, un solo h1, idioma,
 * viewport, textos alternativos, datos estructurados y noindex donde corresponde.
 *   pnpm exec tsx scripts/auditar-seo.ts [http://localhost:3000]
 */
import { chromium } from '@playwright/test'

const base = (process.argv[2] ?? 'http://localhost:3000').replace(/\/$/, '')
const PAGES: { path: string; noindex?: boolean; jsonld?: boolean }[] = [
  { path: '/' }, { path: '/formacion' }, { path: '/oraciones' }, { path: '/oraciones/ave-maria' }, { path: '/parroquias' },
  { path: '/parroquias/el-buen-pastor-mission', jsonld: true }, { path: '/glosario' },
  { path: '/buscar?q=maria', noindex: true }, { path: '/offline', noindex: true },
]

const browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true })
const page = await (await browser.newContext({ serviceWorkers: 'block' })).newPage()
let problems = 0
const consoleErrors: string[] = []
page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text().slice(0, 200)) })
page.on('pageerror', (e) => consoleErrors.push('pageerror: ' + String(e).slice(0, 200)))
const titles = new Map<string, string>()
for (const p of PAGES) {
  await page.goto(base + p.path, { waitUntil: 'networkidle' })
  // Se evalúa como texto para que tsx no inyecte ayudantes (__name) que el navegador no conoce.
  const d = (await page.evaluate(`(() => {
    var q = function (s) { return document.querySelector(s) }
    return {
      title: document.title,
      desc: (q('meta[name=description]') && q('meta[name=description]').getAttribute('content')) || '',
      canonical: (q('link[rel=canonical]') && q('link[rel=canonical]').getAttribute('href')) || '',
      robots: (q('meta[name=robots]') && q('meta[name=robots]').getAttribute('content')) || '',
      h1: document.querySelectorAll('h1').length,
      lang: document.documentElement.lang,
      viewport: !!q('meta[name=viewport]'),
      ogTitle: !!q('meta[property="og:title"]'),
      noAlt: Array.prototype.filter.call(document.querySelectorAll('img'), function (i) { return !i.hasAttribute('alt') }).length,
      jsonld: Array.prototype.map.call(document.querySelectorAll('script[type="application/ld+json"]'), function (s) { try { return JSON.parse(s.textContent || '')['@type'] } catch (e) { return 'INVALIDO' } }),
    }
  })()`)) as { title: string; desc: string; canonical: string; robots: string; h1: number; lang: string; viewport: boolean; ogTitle: boolean; noAlt: number; jsonld: string[] }
  const issues: string[] = []
  if (consoleErrors.length) { issues.push(`errores de consola/CSP: ${consoleErrors.join(' | ')}`); consoleErrors.length = 0 }
  if (!d.title || d.title.length > 70) issues.push(`título (${d.title.length} caracteres)`)
  if (titles.has(d.title)) issues.push(`título repetido con ${titles.get(d.title)}`)
  titles.set(d.title, p.path)
  if (!d.desc || d.desc.length < 40 || d.desc.length > 200) issues.push(`descripción (${d.desc.length} caracteres)`)
  if (!p.noindex && !d.canonical) issues.push('sin canónica')
  if (p.noindex && !/noindex/.test(d.robots)) issues.push('debería tener noindex')
  if (!p.noindex && /noindex/.test(d.robots)) issues.push('tiene noindex y no debería')
  if (d.h1 !== 1) issues.push(`h1: ${d.h1}`)
  if (d.lang !== 'es') issues.push(`lang="${d.lang}"`)
  if (!d.viewport) issues.push('sin viewport')
  if (!d.ogTitle) issues.push('sin og:title')
  if (d.noAlt) issues.push(`${d.noAlt} imagen(es) sin alt`)
  if (p.jsonld && !d.jsonld.includes('Church')) issues.push('sin datos estructurados Church')
  if (d.jsonld.includes('INVALIDO')) issues.push('JSON-LD inválido')
  problems += issues.length
  console.log(`${issues.length ? 'REVISAR' : 'ok     '} ${p.path}  «${d.title}»${issues.length ? '  → ' + issues.join('; ') : ''}`)
}
await browser.close()
console.log(problems ? `\n${problems} observación(es)` : '\nSin observaciones')
process.exit(problems ? 1 : 0)
