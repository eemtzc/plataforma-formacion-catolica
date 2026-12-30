import Link from 'next/link'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { CHURCH_TYPE_LABELS, ZONE_LABELS } from '@/collections/Churches'
import { directionsUrl, listChurches, listCities, telHref } from '@/lib/churches'
import { SiteFooter } from '@/components/site/Footer'
import { SiteHeader } from '@/components/site/Header'
import { pageMeta } from '@/lib/site'

export const dynamic = 'force-dynamic'
export const metadata = pageMeta('Encuentra tu parroquia', 'Parroquias, misiones e iglesias de la Diócesis de El Paso: horarios de misas, confesiones, adoración eucarística y hora santa.', '/parroquias')

type Props = { searchParams: Promise<{ q?: string; tipo?: string; zona?: string; ciudad?: string }> }

const field = 'w-full rounded border-2 border-accent/40 bg-white px-4 py-3 text-accent'

export default async function ParroquiasPage({ searchParams }: Props) {
  const sp = await searchParams
  const payload = await getPayload({ config: await config })
  const { churches, showsHidden } = await listChurches(payload, sp)
  const cities = await listCities(payload)
  const filtered = Boolean(sp.q || sp.tipo || sp.zona || sp.ciudad)

  return (
    <>
      <SiteHeader />
      <main id="contenido" tabIndex={-1}>
        <section className="facet-edge bg-marian py-12 text-ivory">
          <div className="mx-auto max-w-6xl px-4">
            <p className="eyebrow text-gold-bright">Diócesis de El Paso</p>
            <h1 className="font-display text-6xl font-bold leading-[0.95] md:text-7xl">Encuentra tu parroquia</h1>
            <p className="mt-4 max-w-2xl text-lg text-ivory/85">Parroquias, misiones y la catedral. Busca por nombre, por ciudad o por zona.</p>
          </div>
        </section>

        <section className="paper-grain bg-ivory py-10">
          <div className="mx-auto max-w-6xl px-4">
            <form method="get" className="grid gap-4 md:grid-cols-[2fr_1fr_1fr_1fr_auto] md:items-end" role="search" aria-label="Buscar iglesias">
              <div>
                <label htmlFor="q" className="eyebrow mb-2 block text-gold-text">Nombre, ciudad o calle</label>
                <input id="q" name="q" defaultValue={sp.q ?? ''} className={field} placeholder="Por ejemplo: Guadalupe, Socorro" />
              </div>
              <div>
                <label htmlFor="tipo" className="eyebrow mb-2 block text-gold-text">Tipo</label>
                <select id="tipo" name="tipo" defaultValue={sp.tipo ?? ''} className={field}>
                  <option value="">Todos</option>
                  {Object.entries(CHURCH_TYPE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="ciudad" className="eyebrow mb-2 block text-gold-text">Ciudad</label>
                <select id="ciudad" name="ciudad" defaultValue={sp.ciudad ?? ''} className={field}>
                  <option value="">Todas</option>
                  {cities.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="zona" className="eyebrow mb-2 block text-gold-text">Zona</label>
                <select id="zona" name="zona" defaultValue={sp.zona ?? ''} className={field}>
                  <option value="">Todas</option>
                  {Object.entries(ZONE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </div>
              <div className="flex gap-2">
                <button type="submit" className="rounded bg-marian px-6 py-3 font-bold text-ivory hover:bg-ink">Buscar</button>
                {filtered && <Link href="/parroquias" className="rounded border-2 border-accent px-4 py-3 font-semibold text-accent">Limpiar</Link>}
              </div>
            </form>

            {showsHidden && <p className="mt-6 rounded border-2 border-dashed border-gold-text px-4 py-3 text-sm" role="note">Vista de trabajo: aquí aparecen también las iglesias no publicadas.</p>}

            <h2 className="mt-8 font-display text-3xl font-bold text-accent" aria-live="polite">
              {churches.length === 0 ? 'Ninguna coincidencia' : `${churches.length} ${churches.length === 1 ? 'resultado' : 'resultados'}`}
            </h2>

            <ul className="mt-5 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {churches.map((c) => {
                const dir = directionsUrl(c)
                const tel = telHref(c.phone)
                return (
                  <li key={c.id} className="flex flex-col card-leaded p-5">
                    <p className="eyebrow text-gold-text">
                      {CHURCH_TYPE_LABELS[c.type]}{c.city ? ` · ${c.city}` : ''}
                    </p>
                    <h3 className="font-display text-2xl font-bold leading-tight text-accent">
                      <Link href={`/parroquias/${c.slug}`} className="underline-offset-4 hover:underline">{c.name}</Link>
                    </h3>
                    <p className="mt-1 text-sm text-charcoal/80">{c.address ? `${c.address}${c.postalCode ? `, ${c.postalCode}` : ''}` : 'Dirección no disponible'}</p>
                    {tel && c.phone && <p className="text-sm"><a href={tel} className="font-semibold text-accent underline">{c.phone}</a></p>}
                    <div className="mt-auto flex flex-wrap gap-2 pt-4">
                      <Link href={`/parroquias/${c.slug}`} className="rounded bg-marian px-4 py-2 text-sm font-bold text-ivory hover:bg-ink">Ver horarios</Link>
                      {dir && <a href={dir} target="_blank" rel="noopener noreferrer" className="rounded border-2 border-accent px-4 py-2 text-sm font-semibold text-accent hover:bg-marian hover:text-ivory">Cómo llegar<span className="sr-only"> (se abre en otra pestaña)</span></a>}
                    </div>
                  </li>
                )
              })}
            </ul>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  )
}
