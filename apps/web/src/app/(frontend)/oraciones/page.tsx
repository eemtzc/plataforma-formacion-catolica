import Image from 'next/image'
import Link from 'next/link'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { canSeeDrafts } from '@/lib/articles'
import { listPrayers } from '@/lib/prayers'
import { SiteFooter } from '@/components/site/Footer'
import { SiteHeader } from '@/components/site/Header'
import { pageMeta } from '@/lib/site'

export const dynamic = 'force-dynamic'
export const metadata = pageMeta('Oraciones', 'Las oraciones de siempre, para rezar en casa, en familia o en la iglesia.', '/oraciones')

export default async function OracionesPage() {
  const payload = await getPayload({ config: await config })
  const drafts = await canSeeDrafts(payload)
  const prayers = await listPrayers(payload, drafts)

  return (
    <>
      <SiteHeader />
      <main id="contenido" tabIndex={-1}>
        <section className="facet-edge bg-marian py-14 text-ivory">
          <div className="mx-auto max-w-6xl px-4">
            <p className="eyebrow text-gold-bright">Hagamos Oración</p>
            <h1 className="font-display text-6xl font-bold leading-[0.95] md:text-7xl">Oraciones</h1>
            <p className="mt-4 max-w-2xl text-lg text-ivory/85">Las oraciones de siempre, para rezar en casa, en familia o en la iglesia.</p>
          </div>
        </section>
        <section className="paper-grain bg-ivory py-12">
          <div className="mx-auto max-w-6xl px-4">
            {drafts && <p className="mb-6 rounded border-2 border-dashed border-gold-text px-4 py-3 text-sm" role="note">Vista de trabajo: aquí aparecen también las oraciones que aún no están publicadas.</p>}
            {prayers.length === 0 ? (
              <p className="text-lg">Todavía no hay oraciones publicadas.</p>
            ) : (
              <ul className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                {prayers.map((p) => (
                  <li key={p.id} className="card-leaded">
                    {p.image?.url && (
                      <div className="relative aspect-[16/9] w-full">
                        <Image src={p.image.url} alt="" fill sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw" className="object-cover" />
                      </div>
                    )}
                    <div className="p-6">
                    <h2 className="font-display text-3xl font-bold leading-tight text-accent">
                      <Link href={`/oraciones/${p.slug}`} className="underline-offset-4 hover:underline">{p.title}</Link>
                    </h2>
                    {drafts && !p.published && <p className="mt-3"><span className="rounded bg-gold-bright px-2 py-0.5 text-xs font-semibold text-ink">Sin publicar</span></p>}
                    </div>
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
