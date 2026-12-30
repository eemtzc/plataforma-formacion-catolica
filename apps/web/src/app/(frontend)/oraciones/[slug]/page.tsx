import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getPayload } from 'payload'
import ReactMarkdown from 'react-markdown'
import config from '@/payload.config'
import { canSeeDrafts } from '@/lib/articles'
import { getPrayerBySlug } from '@/lib/prayers'
import { pageMeta, snippet } from '@/lib/site'
import { FacetPattern } from '@/components/site/FacetPattern'
import { SiteFooter } from '@/components/site/Footer'
import { SiteHeader } from '@/components/site/Header'

export const dynamic = 'force-dynamic'

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props) {
  const { slug } = await params
  const payload = await getPayload({ config: await config })
  const p = await getPrayerBySlug(payload, slug, await canSeeDrafts(payload))
  if (!p) return { title: 'Hagamos Oración', robots: { index: false } }
  return pageMeta(p.title, snippet(p.body) ?? 'Oración católica.', `/oraciones/${slug}`, { noindex: !p.published })
}

export default async function PrayerPage({ params }: Props) {
  const { slug } = await params
  const payload = await getPayload({ config: await config })
  const p = await getPrayerBySlug(payload, slug, await canSeeDrafts(payload))
  if (!p) notFound()

  return (
    <>
      {!p.published && <p className="bg-gold-bright px-4 py-1.5 text-center text-sm font-semibold text-ink">Vista previa: esta oración no está publicada. El público no la ve.</p>}
      <SiteHeader />
      <main id="contenido" tabIndex={-1}>
        <section className="relative isolate overflow-hidden bg-marian text-ivory">
          {p.image?.url ? (
            <>
              <Image src={p.image.url} alt="" fill priority sizes="100vw" className="-z-20 object-cover" />
              <div className="absolute inset-0 -z-10 bg-gradient-to-r from-marian/95 via-marian/75 to-marian/40" aria-hidden="true" />
            </>
          ) : (
            <FacetPattern className="absolute inset-0 -z-10 h-full w-full opacity-40" />
          )}
          <div className="mx-auto max-w-6xl px-4 py-16 md:py-24">
            <nav aria-label="Ruta" className="text-sm text-ivory/80">
              <Link href="/" className="underline-offset-4 hover:underline">Inicio</Link> <span aria-hidden="true">›</span>{' '}
              <Link href="/oraciones" className="underline-offset-4 hover:underline">Oraciones</Link> <span aria-hidden="true">›</span>{' '}
              <span aria-current="page">{p.title}</span>
            </nav>
            <h1 className="rise mt-5 max-w-4xl font-display text-5xl font-bold leading-[0.98] md:text-7xl">{p.title}</h1>
            {p.image?.url && <p className="mt-6 text-xs text-ivory/80">Foto: {p.image.credit}. Licencia: {p.image.license}.</p>}
          </div>
        </section>
        <section className="bg-ivory py-12">
          <div className="mx-auto max-w-6xl px-4">
            <div className="max-w-[60ch] space-y-5 font-display text-2xl leading-relaxed text-charcoal md:text-3xl [&_p]:whitespace-pre-line [&_strong]:font-bold">
              <ReactMarkdown>{p.body}</ReactMarkdown>
            </div>
            <p className="mt-12 max-w-[68ch] border-t border-accent/20 pt-4 text-sm text-charcoal/80">
              Fuente del texto: {p.sourceUrl ? <a href={p.sourceUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-accent underline">{p.source}<span className="sr-only"> (se abre en otra pestaña)</span></a> : p.source}.
            </p>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  )
}
