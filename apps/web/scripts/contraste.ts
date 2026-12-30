/**
 * Verifica el contraste (WCAG 2.x) de los pares texto/fondo del sitio, en modo claro y oscuro,
 * leyendo los colores de globals.css. Falla (código 1) si algún par no llega a su mínimo.
 *   pnpm exec tsx scripts/contraste.ts
 * Mínimos: 4.5 texto normal, 3 texto grande (24 px o 19 px en negrita) y elementos de interfaz.
 */
import { readFileSync } from 'node:fs'
import { COLOR_FILL } from '../src/components/site/liturgyTheme'

const css = readFileSync(new URL('../src/app/(frontend)/globals.css', import.meta.url), 'utf8')
const theme = css.match(/@theme\s*{([\s\S]*?)\n}/)![1]
const dark = css.match(/html\[data-theme='dark'\]\s*{([\s\S]*?)\n}/)![1]
const vars = (block: string) => Object.fromEntries([...block.matchAll(/--([\w-]+):\s*(#[0-9a-fA-F]{6})/g)].map((m) => [m[1], m[2]]))
const light = vars(theme)
const darkV: Record<string, string> = { ...light, ...vars(dark), 'surface': vars(dark).surface, 'color-surface': vars(dark).surface }
const lightV: Record<string, string> = { ...light, surface: light['color-ivory'] }

const lum = (hex: string) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
}
const ratio = (a: string, b: string) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p)
  return (x + 0.05) / (y + 0.05)
}

type Pair = { what: string; fg: string; bg: string; min: number }
// Nombres: variables de globals.css (sin "--").
const pairs = (v: Record<string, string>): Pair[] => [
  { what: 'Texto principal sobre superficie', fg: v['color-charcoal'], bg: v.surface, min: 4.5 },
  { what: 'Texto principal sobre tarjeta', fg: v['color-charcoal'], bg: v['color-paper'], min: 4.5 },
  { what: 'Azul de acento (texto) sobre superficie', fg: v['color-accent'], bg: v.surface, min: 4.5 },
  { what: 'Azul de acento (texto) sobre tarjeta', fg: v['color-accent'], bg: v['color-paper'], min: 4.5 },
  { what: 'Dorado de texto sobre superficie', fg: v['color-gold-text'], bg: v.surface, min: 4.5 },
  { what: 'Dorado de texto sobre tarjeta', fg: v['color-gold-text'], bg: v['color-paper'], min: 4.5 },
  { what: 'Marfil sobre azul mariano (franjas)', fg: v['color-ivory'], bg: v['color-marian'], min: 4.5 },
  { what: 'Marfil sobre tinta (menú y pie)', fg: v['color-ivory'], bg: v['color-ink'], min: 4.5 },
  { what: 'Dorado brillante sobre tinta', fg: v['color-gold-bright'], bg: v['color-ink'], min: 4.5 },
  { what: 'Dorado brillante sobre azul mariano', fg: v['color-gold-bright'], bg: v['color-marian'], min: 4.5 },
  { what: 'Tinta sobre dorado brillante (botones)', fg: v['color-ink'], bg: v['color-gold-bright'], min: 4.5 },
  ...Object.entries(COLOR_FILL).map(([k, c]) => ({ what: `Texto de la tarjeta litúrgica (${k}), pares de liturgyTheme`, fg: c.fg, bg: c.bg, min: 4.5 })),
]
// Informativo, no cuenta: filetes decorativos (no identifican un control; WCAG 1.4.11 no los exige).
const decorative: Pair[] = [{ what: 'Filete dorado decorativo sobre superficie', fg: '', bg: '', min: 3 }]

let bad = 0
for (const [name, v] of [['claro', lightV], ['oscuro', darkV]] as const) {
  console.log(`\nModo ${name}`)
  for (const p of pairs(v)) {
    if (!p.fg || !p.bg) { console.log(`  ?? ${p.what}: falta un color`); bad++; continue }
    const r = ratio(p.fg, p.bg)
    const ok = r >= p.min
    if (!ok) bad++
    console.log(`  ${ok ? 'ok  ' : 'FALLA'} ${r.toFixed(2).padStart(5)}  (mín ${p.min})  ${p.what}`)
  }
}
for (const [name, v] of [['claro', lightV], ['oscuro', darkV]] as const) console.log(`Informativo (${name}): ${decorative[0].what} = ${ratio(v['color-gold'], v.surface).toFixed(2)}`)
console.log(bad ? `\n${bad} par(es) no cumplen` : '\nTodos los pares cumplen')
process.exit(bad ? 1 : 0)
