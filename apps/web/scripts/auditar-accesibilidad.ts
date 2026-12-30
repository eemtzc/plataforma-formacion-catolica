/**
 * Auditoría automática de accesibilidad con axe-core (WCAG 2.0/2.1 A y AA) sobre las páginas públicas,
 * en modo claro y oscuro, escritorio y celular. Usa el Chrome del sistema; no descarga nada.
 *   pnpm exec tsx scripts/auditar-accesibilidad.ts [http://localhost:3000]
 * Es una ayuda: no sustituye la revisión manual con teclado y lector de pantalla.
 */
import { readdirSync, readFileSync } from 'node:fs'
import { chromium } from '@playwright/test'

const base = (process.argv[2] ?? 'http://localhost:3000').replace(/\/$/, '')
const pnpmDir = new URL('../node_modules/.pnpm/', import.meta.url).pathname
const axeDir = readdirSync(pnpmDir).find((d) => d.startsWith('axe-core@'))
if (!axeDir) throw new Error('No se encontró axe-core en node_modules')
const axeSource = readFileSync(`${pnpmDir}${axeDir}/node_modules/axe-core/axe.min.js`, 'utf8')

const PAGES = ['/', '/formacion', '/oraciones', '/oraciones/ave-maria', '/parroquias', '/parroquias/el-buen-pastor-mission', '/glosario', '/buscar?q=maria', '/offline']
const VIEWS = [
  { name: 'escritorio', viewport: { width: 1280, height: 800 } },
  { name: 'celular', viewport: { width: 375, height: 700 } },
]

const browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true })
let total = 0
for (const scheme of ['light', 'dark'] as const) {
  for (const view of VIEWS) {
    const ctx = await browser.newContext({ colorScheme: scheme, viewport: view.viewport, serviceWorkers: 'block' })
    const page = await ctx.newPage()
    for (const path of PAGES) {
      const res = await page.goto(base + path, { waitUntil: 'networkidle' })
      await page.waitForTimeout(400)
      await page.addScriptTag({ content: axeSource })
      const out = await page.evaluate(async () => {
        // @ts-expect-error axe se inyecta arriba
        const r = await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } })
        return r.violations.map((v: any) => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.slice(0, 3).map((n: any) => ({ target: n.target.join(' '), html: n.html.slice(0, 140) })), count: v.nodes.length }))
      })
      if (out.length) {
        total += out.length
        console.log(`\n[${scheme} · ${view.name}] ${path} (${res?.status()})`)
        for (const v of out) {
          console.log(`  ${v.impact} ${v.id}: ${v.help} (${v.count})`)
          for (const n of v.nodes) console.log(`     ${n.target}  ${n.html}`)
        }
      }
    }
    await ctx.close()
  }
}
await browser.close()
console.log(total ? `\n${total} tipo(s) de problema encontrados` : '\nSin violaciones de axe en las páginas revisadas')
process.exit(total ? 1 : 0)
