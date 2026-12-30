import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getPayload } from 'payload'
import ReactMarkdown from 'react-markdown'
import config from '@/payload.config'
import { DOCTRINAL_LABELS, FORMATION_LABELS, STATUS_LABELS } from '@/collections/Articles'
import { BIBLE_BOOK_NAME } from '@/lib/bibleBooks'
import { canSeeDrafts, getArticleBySlug } from '@/lib/articles'
import { pageMeta, snippet } from '@/lib/site'
import { FacetPattern } from '@/components/site/FacetPattern'
import { SiteFooter } from '@/components/site/Footer'
import { SiteHeader } from '@/components/site/Header'
import { ReadingControls } from '@/components/site/ReadingControls'

export const dynamic = 'force-dynamic'

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props) {
  const { slug } = await params
  const payload = await getPayload({ config: await config })
  const a = await getArticleBySlug(payload, slug, await canSeeDrafts(payload))
  if (!a) return { title: 'Hagamos Oración', robots: { index: false } }
  const m = pageMeta(a.title, snippet(a.summary) ?? snippet(a.body) ?? 'Artículo de formación católica.', `/formacion/${slug}`, { noindex: a.status !== 'PUBLISHED' })
  return { ...m, openGraph: { ...m.openGraph, type: 'article', ...(a.image?.url ? { images: [{ url: a.image.url, alt: a.image.alt }] } : {}) } }
}

export default async function ArticlePage({ params }: Props) {
  const { slug } = await params
  const payload = await getPayload({ config: await config })
  const drafts = await canSeeDrafts(payload)
  const a = await getArticleBySlug(payload, slug, drafts)
  if (!a) notFound()

  const scripture = a.scriptureRefs ?? []
  const catechism = a.catechismRefs ?? []
  const verified = a.status === 'PUBLISHED'
  const hasBody = Boolean(a.body?.trim())

  return (
    <>
      {!verified && (
        <p data-chrome className="bg-gold-bright px-4 py-1.5 text-center text-sm font-semibold text-ink">
          Vista previa: este artículo está en «{STATUS_LABELS[a.status]}». El público no lo vería hasta que sea revisado y publicado.
        </p>
      )}
      <SiteHeader />
      <main id="contenido" tabIndex={-1}>
        {/* Cabecera */}
        <section data-chrome className="relative isolate overflow-hidden bg-marian text-ivory">
          <FacetPattern className="absolute inset-0 -z-10 h-full w-full opacity-40" />
          <div className="mx-auto max-w-6xl px-4 py-12 md:py-16">
            <nav aria-label="Ruta" className="text-sm text-ivory/80">
              <Link href="/" className="underline-offset-4 hover:underline">Inicio</Link> <span aria-hidden="true">›</span>{' '}
              <Link href="/formacion" className="underline-offset-4 hover:underline">Formación</Link> <span aria-hidden="true">›</span>{' '}
              <span aria-current="page">{a.title}</span>
            </nav>
            <h1 className="rise mt-5 max-w-4xl font-display text-5xl font-bold leading-[0.98] md:text-7xl">{a.title}</h1>
            <ul className="rise mt-6 flex flex-wrap gap-2 text-sm font-semibold" style={{ ['--i' as string]: 1 }}>
              <li className="rounded border-2 border-gold bg-ink px-3 py-1 text-gold-bright">{DOCTRINAL_LABELS[a.doctrinalClassification]}</li>
              {a.formationLevel && <li className="rounded border-2 border-gold px-3 py-1">Nivel {FORMATION_LABELS[a.formationLevel].toLowerCase()}</li>}
              {!verified && <li className="rounded border-2 border-gold-bright bg-gold-bright px-3 py-1 text-ink">Pendiente de verificación doctrinal</li>}
            </ul>
          </div>
        </section>

        {/* Lectura */}
        <section className="bg-ivory py-12">
          <div className="reading-grid mx-auto grid max-w-6xl gap-12 px-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
            <article className="reading-article">
              <ReadingControls />
              <h1 className="reading-title font-display text-5xl font-bold leading-tight">{a.title}</h1>
              {a.summary && <p className="font-display text-2xl font-medium leading-snug text-accent md:text-3xl">{a.summary}</p>}

              {a.image?.url && (
                <figure className="my-8">
                  <div className="lead-frame mx-auto w-fit max-w-full bg-ink">
                    <Image src={a.image.url} alt={a.image.alt} width={a.image.width ?? 800} height={a.image.height ?? 600} className="mx-auto max-h-[34rem] w-auto" sizes="(min-width: 1024px) 40rem, 100vw" priority />
                  </div>
                  <figcaption className="mt-4 text-center text-sm text-charcoal/80">
                    {a.image.alt}. Imagen: {a.image.credit}. Licencia: {a.image.license}.
                  </figcaption>
                </figure>
              )}

              {hasBody ? (
                <div className="reading-body mt-8 max-w-[68ch] space-y-5 text-lg leading-8 [&_a]:text-accent [&_a]:underline [&_h2]:mt-10 [&_h2]:font-display [&_h2]:text-4xl [&_h2]:font-bold [&_h2]:text-accent [&_h3]:mt-8 [&_h3]:font-display [&_h3]:text-3xl [&_h3]:font-bold [&_h3]:text-accent [&_li]:ml-6 [&_ol]:list-decimal [&_ul]:list-disc [&_blockquote]:border-l-4 [&_blockquote]:border-gold [&_blockquote]:pl-4 [&_blockquote]:italic">
                  <ReactMarkdown>{a.body ?? ''}</ReactMarkdown>
                </div>
              ) : (
                <p className="mt-8 rounded border-2 border-dashed border-gold-text px-4 py-3 text-sm" role="note">Este artículo todavía no tiene contenido.</p>
              )}

              <p className="mt-12 max-w-[68ch] border-t border-accent/20 pt-4 text-sm text-charcoal/80">
                Este artículo es material de formación y no sustituye el Magisterio ni la guía de un sacerdote.{' '}
                {a.aiAssisted ? 'Se redactó con ayuda de inteligencia artificial.' : 'Redactado sin ayuda de inteligencia artificial.'}{' '}
                {verified ? '' : 'Revisión doctrinal: pendiente.'}
              </p>
            </article>

            {/* Referencias */}
            <aside aria-labelledby="refs-titulo" data-reading-hide className="self-start lg:sticky lg:top-6">
              <div className="card-leaded">
                <h2 id="refs-titulo" className="px-5 pt-4 font-display text-3xl font-bold text-accent">Referencias</h2>
                <div className="space-y-5 px-5 pb-5 pt-2">
                  <div>
                    <h3 className="eyebrow text-gold-text">Escritura</h3>
                    {scripture.length === 0 ? (
                      <p className="text-sm text-charcoal/70">Sin citas cargadas.</p>
                    ) : (
                      <ul className="mt-1 space-y-1">
                        {scripture.map((r, i) => (
                          <li key={r.id ?? i}>
                            {BIBLE_BOOK_NAME[r.book] ?? r.book} {r.chapter}
                            {r.verses ? `, ${r.verses}` : ''}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                  <div>
                    <h3 className="eyebrow text-gold-text">Catecismo de la Iglesia Católica</h3>
                    {catechism.length === 0 ? (
                      <p className="text-sm text-charcoal/70">Sin números cargados.</p>
                    ) : (
                      <ul className="mt-1 space-y-2">
                        {catechism.map((r, i) => (
                          <li key={r.id ?? i}>
                            {r.to && r.to !== r.from ? `Números ${r.from} al ${r.to}` : `Número ${r.from}`}
                            {r.officialUrl && (
                              <a href={r.officialUrl} target="_blank" rel="noopener noreferrer" className="mt-0.5 block text-sm font-semibold text-accent underline">
                                Ver texto oficial <span aria-hidden="true">↗</span>
                                <span className="sr-only"> (se abre en otra pestaña)</span>
                              </a>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </div>
            </aside>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  )
}
