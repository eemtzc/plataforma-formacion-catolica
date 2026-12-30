import Link from 'next/link'
import { RosetteMark } from './Rosette'
import { ThemeToggle } from './ThemeToggle'

const links = [
  { href: '/', label: 'Inicio' },
  { href: '/formacion', label: 'Formación' },
  { href: '/#liturgia', label: 'Liturgia' },
  { href: '/oraciones', label: 'Oraciones' },
  { href: '/glosario', label: 'Glosario' },
  { href: '/parroquias', label: 'Encuentra tu parroquia' },
  { href: '/buscar', label: 'Buscar' },
]

export function SiteHeader() {
  return (
    <header data-chrome className="relative z-20 border-b-2 border-gold bg-ink text-ivory">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
        <Link href="/" className="flex items-center gap-3" aria-label="Hagamos Oración, inicio">
          <RosetteMark />
          <span className="font-display text-2xl font-bold tracking-wide">Hagamos Oración</span>
        </Link>

        {/* Escritorio */}
        <nav aria-label="Principal" className="hidden items-center gap-6 md:flex">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="font-semibold text-ivory/90 underline-offset-8 hover:text-gold-bright hover:underline">
              {l.label}
            </Link>
          ))}
          <ThemeToggle />
          <span className="flex items-center gap-2 text-ivory/60" title="Sitio en preparación">
            Caballeros de Colón
            <span className="rounded border border-gold px-2 py-0.5 text-xs font-semibold text-gold-bright">Próximamente</span>
          </span>
        </nav>

        {/* Móvil: sin JavaScript */}
        <details className="group relative md:hidden">
          <summary className="cursor-pointer list-none rounded border border-gold px-3 py-2 font-semibold" aria-label="Abrir menú">
            Menú
          </summary>
          <nav aria-label="Principal (móvil)" className="absolute right-0 mt-2 w-72 border border-gold bg-ink p-4 shadow-2xl">
            <ul className="space-y-3">
              {links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="block py-1 font-semibold">
                    {l.label}
                  </Link>
                </li>
              ))}
              <li>
                <ThemeToggle />
              </li>
              <li className="flex items-center gap-2 py-1 text-ivory/60">
                Caballeros de Colón
                <span className="rounded border border-gold px-2 py-0.5 text-xs font-semibold text-gold-bright">Próximamente</span>
              </li>
            </ul>
          </nav>
        </details>
      </div>
    </header>
  )
}
