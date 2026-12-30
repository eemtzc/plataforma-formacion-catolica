import Link from 'next/link'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { canSeeDrafts } from '@/lib/articles'
import { KIND_LABEL, searchSite } from '@/lib/search'
import { SiteFooter } from '@/components/site/Footer'
import { SiteHeader } from '@/components/site/Header'
import { pageMeta } from '@/lib/site'

export const dynamic = 'force-dynamic'
export const metadata = pageMeta('Buscar', 'Busca en formación, oraciones, glosario e iglesias.', '/buscar', { noindex: true })

export default async function BuscarPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const q = ((await searchParams).q ?? '').trim().slice(0, 100)
  const payload = await getPayload({ config: await config })
  const drafts = await canSeeDrafts(payload)
  const hits = q ? await searchSite(payload, q, drafts) : []

  return (
    <>
      <SiteHeader />
      <main id="contenido" tabIndex={-1}>
        <section className="facet-edge bg-marian py-14 text-ivory">
          <div className="mx-auto max-w-6xl px-4">
            <h1 className="font-display text-6xl font-bold leading-[0.95] md:text-7xl">Buscar</h1>
            <form action="/buscar" method="get" role="search" className="mt-6 flex max-w-2xl gap-2">
              <label htmlFor="q" className="sr-only">Buscar en el sitio</label>
              <input id="q" name="q" type="search" defaultValue={q} placeholder="Oraciones, temas, iglesias o ciudades" className="min-w-0 flex-1 rounded border-2 border-gold bg-ivory px-4 py-3 text-lg text-charcoal" />
              <button type="submit" className="rounded border-2 border-gold-bright bg-gold-bright px-5 py-3 font-semibold text-ink">Buscar</button>
            </form>
          </div>
        </section>
        <section className="paper-grain bg-ivory py-12">
          <div className="mx-auto max-w-3xl px-4" aria-live="polite">
            {!q ? (
              <p className="text-lg">Escribe una palabra para buscar en formación, oraciones, glosario e iglesias. No importan los acentos ni las mayúsculas.</p>
            ) : hits.length === 0 ? (
              <p className="text-lg">No encontramos resultados para «{q}». Prueba con otra palabra o con menos palabras.</p>
            ) : (
              <>
                <p className="mb-6 text-lg">{hits.length === 1 ? '1 resultado' : `${hits.length} resultados`} para «{q}»</p>
                <ul className="space-y-4">
                  {hits.map((h) => (
                    <li key={h.kind + h.url} className="card-leaded p-5">
                      <p className="text-sm font-semibold text-gold-text">{KIND_LABEL[h.kind]}</p>
                      <h2 className="font-display text-2xl font-bold">
                        <Link href={h.url} className="underline-offset-4 hover:underline">{h.title}</Link>
                      </h2>
                      {h.snippet && <p className="mt-1 text-charcoal/85">{h.snippet}</p>}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  )
}
