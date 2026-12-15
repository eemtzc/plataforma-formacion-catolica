import { getPayload } from 'payload'
import React from 'react'

import config from '@/payload.config'
import { getActiveBanners } from '@/lib/banners'
import { todayInElPaso } from '@/lib/liturgia'
import { Carousel, type Slide } from '@/components/site/Carousel'
import { FinderDemo } from '@/components/site/FinderDemo'
import { SiteFooter } from '@/components/site/Footer'
import { SiteHeader } from '@/components/site/Header'
import { LiturgicalSection } from '@/components/site/LiturgicalSection'

// La fecha cambia cada día: nunca se genera una sola vez.
export const dynamic = 'force-dynamic'

type Props = { searchParams: Promise<{ fecha?: string }> }

export default async function HomePage({ searchParams }: Props) {
  const { fecha } = await searchParams
  // Solo en desarrollo: ?fecha=2026-12-13 permite ver cómo luce otro día (por ejemplo un domingo rosa).
  const preview = process.env.NODE_ENV !== 'production' && fecha && /^\d{4}-\d{2}-\d{2}$/.test(fecha) ? fecha : null
  const today = preview ?? todayInElPaso()
  const todayDow = new Date(`${today}T00:00:00Z`).getUTCDay()

  const payload = await getPayload({ config: await config })
  const banners = await getActiveBanners(payload, today)
  const slides: Slide[] = banners.map((b) => ({
    id: b.id,
    title: b.title,
    src: b.image.url ?? '',
    alt: b.image.alt,
    link: b.link,
  }))

  return (
    <>
      <p className="bg-gold-bright px-4 py-1.5 text-center text-sm font-semibold text-ink">
        {preview ? `Vista de prueba para el ${preview}. ` : ''}Contenido de formación; no es documento oficial de la Iglesia.
      </p>
      <SiteHeader />
      <main>
        {slides.length > 0 && (
          <section className="relative isolate overflow-hidden bg-ink pb-12 pt-8 md:pb-20 md:pt-12">
            <div className="mx-auto max-w-6xl px-4">
              <Carousel slides={slides} />
            </div>
          </section>
        )}

        <LiturgicalSection today={today} />

        <section id="parroquias" aria-labelledby="parroquias-titulo" className="bg-ivory py-14">
          <div className="mx-auto max-w-6xl px-4">
            <p className="eyebrow text-gold-text">Diócesis de El Paso</p>
            <h2 id="parroquias-titulo" className="font-display text-5xl font-bold text-marian md:text-6xl">
              Encuentra tu parroquia
            </h2>
            <p className="mt-3 max-w-2xl text-lg text-charcoal/85">Busca por lo que necesitas, por el día y por el idioma, o escribe el nombre de tu parroquia, iglesia o misión.</p>
            <div className="mt-10">
              <FinderDemo todayDow={todayDow} />
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  )
}
