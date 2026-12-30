import Link from 'next/link'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { DOCTRINAL_LABELS, FORMATION_LABELS, STATUS_LABELS } from '@/collections/Articles'
import { canSeeDrafts, listArticles } from '@/lib/articles'
import { SiteFooter } from '@/components/site/Footer'
import { SiteHeader } from '@/components/site/Header'
import { pageMeta } from '@/lib/site'

export const dynamic = 'force-dynamic'
export const metadata = pageMeta('Formación', 'Artículos de formación católica en lenguaje sencillo, con referencias a la Escritura y al Catecismo.', '/formacion')

export default async function FormacionPage() {
  const payload = await getPayload({ config: await config })
  const drafts = await canSeeDrafts(payload)
  const articles = await listArticles(payload, drafts)

  return (
    <>
      <SiteHeader />
      <main id="contenido" tabIndex={-1}>
        <section className="facet-edge bg-marian py-14 text-ivory">
          <div className="mx-auto max-w-6xl px-4">
            <p className="eyebrow text-gold-bright">Hagamos Oración</p>
            <h1 className="font-display text-6xl font-bold leading-[0.95] md:text-7xl">Formación</h1>
            <p className="mt-4 max-w-2xl text-lg text-ivory/85">Artículos para conocer y vivir la fe, en lenguaje claro y con sus fuentes.</p>
          </div>
        </section>
        <section className="paper-grain bg-ivory py-12">
          <div className="mx-auto max-w-6xl px-4">
            {drafts && <p className="mb-6 rounded border-2 border-dashed border-gold-text px-4 py-3 text-sm" role="note">Vista de trabajo: aquí aparecen también los artículos que aún no están publicados.</p>}
            {articles.length === 0 ? (
              <p className="text-lg">Todavía no hay artículos publicados.</p>
            ) : (
              <ul className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                {articles.map((a) => (
                  <li key={a.id} className="card-leaded p-6">
                    <p className="eyebrow text-gold-text">{DOCTRINAL_LABELS[a.doctrinalClassification]}</p>
                    <h2 className="mt-1 font-display text-3xl font-bold leading-tight text-accent">
                      <Link href={`/formacion/${a.slug}`} className="underline-offset-4 hover:underline">{a.title}</Link>
                    </h2>
                    {a.summary && <p className="mt-3 line-clamp-4 text-base text-charcoal/85">{a.summary}</p>}
                    <p className="mt-4 flex flex-wrap gap-2 text-xs font-semibold">
                      {a.formationLevel && <span className="rounded border border-accent px-2 py-0.5 text-accent">Nivel {FORMATION_LABELS[a.formationLevel].toLowerCase()}</span>}
                      {drafts && a.status !== 'PUBLISHED' && <span className="rounded bg-gold-bright px-2 py-0.5 text-ink">{STATUS_LABELS[a.status]}</span>}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  )
}
