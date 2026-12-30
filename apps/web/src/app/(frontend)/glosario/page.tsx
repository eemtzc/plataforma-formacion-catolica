import { getPayload } from 'payload'
import config from '@/payload.config'
import { canSeeDrafts } from '@/lib/articles'
import { groupByLetter, listTerms } from '@/lib/glossary'
import { SiteFooter } from '@/components/site/Footer'
import { SiteHeader } from '@/components/site/Header'
import { pageMeta } from '@/lib/site'

export const dynamic = 'force-dynamic'
export const metadata = pageMeta('Glosario', 'Las palabras de la fe católica, explicadas sin jerga y con su fuente.', '/glosario')

export default async function GlosarioPage() {
  const payload = await getPayload({ config: await config })
  const drafts = await canSeeDrafts(payload)
  const terms = await listTerms(payload, drafts)
  const groups = groupByLetter(terms)

  return (
    <>
      <SiteHeader />
      <main id="contenido" tabIndex={-1}>
        <section data-chrome className="facet-edge bg-marian py-14 text-ivory">
          <div className="mx-auto max-w-6xl px-4">
            <p className="eyebrow text-gold-bright">Hagamos Oración</p>
            <h1 className="font-display text-6xl font-bold leading-[0.95] md:text-7xl">Glosario</h1>
            <p className="mt-4 max-w-2xl text-lg text-ivory/85">Las palabras de la fe, explicadas sin jerga.</p>
          </div>
        </section>
        <section className="paper-grain bg-ivory py-12">
          <div className="mx-auto max-w-3xl px-4">
            {drafts && <p className="mb-6 rounded border-2 border-dashed border-gold-text px-4 py-3 text-sm" role="note">Vista de trabajo: aquí aparecen también los términos que aún no están publicados.</p>}
            {groups.length === 0 ? (
              <p className="text-lg">Todavía no hay términos publicados.</p>
            ) : (
              <>
                <nav aria-label="Índice por letra" className="mb-10 flex flex-wrap gap-2">
                  {groups.map((g) => (
                    <a key={g.letter} href={`#letra-${g.letter}`} className="rounded border-2 border-accent px-3 py-1 font-display text-xl font-bold text-accent hover:border-gold-bright hover:bg-gold-bright hover:text-ink">
                      {g.letter}
                    </a>
                  ))}
                </nav>
                {groups.map((g) => (
                  <section key={g.letter} id={`letra-${g.letter}`} aria-labelledby={`h-${g.letter}`} className="mb-10 scroll-mt-6">
                    <h2 id={`h-${g.letter}`} className="mb-4 border-b-2 border-gold pb-1 font-display text-4xl font-bold text-accent">{g.letter}</h2>
                    <dl className="space-y-8">
                      {g.terms.map((t) => (
                        <div key={t.id} id={t.slug ?? undefined} className="scroll-mt-6">
                          <dt className="font-display text-3xl font-bold">{t.term}</dt>
                          <dd className="mt-1 space-y-3 [&_p]:whitespace-pre-line">
                            {t.definition.split(/\n\s*\n/).map((p, i) => (
                              <p key={i}>{p}</p>
                            ))}
                            <p className="text-sm text-charcoal/80">
                              Fuente: {t.sourceUrl ? <a href={t.sourceUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-accent underline">{t.source}<span className="sr-only"> (se abre en otra pestaña)</span></a> : t.source}
                              {!t.published && ' · Sin publicar'}
                            </p>
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </section>
                ))}
              </>
            )}
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  )
}
