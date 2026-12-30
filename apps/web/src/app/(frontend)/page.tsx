import { getPayload } from 'payload'
import React from 'react'

import config from '@/payload.config'
import { getActiveBanners } from '@/lib/banners'
import { canSeeDrafts } from '@/lib/articles'
import { applyPrecedence, celebrationsOn, isSunday } from '@/lib/celebrations'
import { dayInfo } from '@/lib/liturgia'
import { todayInElPaso } from '@/lib/liturgia'
import { Carousel, type Slide } from '@/components/site/Carousel'
import { CHURCH_TYPE_LABELS, DAYS, LANGUAGE_LABELS } from '@/collections/Churches'
import { directionsUrl, listChurches, telHref } from '@/lib/churches'
import { daysText, rangeText } from '@/lib/horarios'
import { ChurchFinder, type FinderChurch, type Kind } from '@/components/site/ChurchFinder'
import { SiteFooter } from '@/components/site/Footer'
import { SiteHeader } from '@/components/site/Header'
import { LiturgicalSection } from '@/components/site/LiturgicalSection'

export const metadata = { alternates: { canonical: '/' } }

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
  const celebrations = applyPrecedence(today, await celebrationsOn(payload, today), dayInfo(today).season)
  const slides: Slide[] = banners.map((b) => ({
    id: b.id,
    title: b.title,
    src: b.image.url ?? '',
    alt: b.image.alt,
    link: b.link,
  }))

  // Solo las iglesias con horarios estructurados (ya revisados) entran al buscador.
  const FINDER_KINDS: Kind[] = ['MASS', 'CONFESSION', 'ADORATION', 'HOLY_HOUR']
  const { churches } = await listChurches(payload, {})
  const finderChurches: FinderChurch[] = churches
    .map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      typeLabel: CHURCH_TYPE_LABELS[c.type],
      city: c.city ?? undefined,
      address: c.address ? [c.address, c.city].filter(Boolean).join(', ') : undefined,
      phone: c.phone ?? undefined,
      tel: telHref(c.phone) ?? undefined,
      directions: directionsUrl(c) ?? undefined,
      entries: (c.schedules ?? [])
        .filter((r) => FINDER_KINDS.includes(r.kind as Kind))
        .map((r) => {
          const days = (r.days ?? []) as (typeof DAYS)[number][]
          const frequency = (r.frequency ?? 'ALL') as Parameters<typeof daysText>[0]['frequency']
          return {
            kind: r.kind as Kind,
            dayIdx: days.map((d) => DAYS.indexOf(d)),
            days: daysText({ days, frequency }),
            time: rangeText(r.startTime ?? undefined, r.endTime ?? undefined),
            lang: r.language ?? undefined,
            langLabel: r.language ? LANGUAGE_LABELS[r.language] : undefined,
            precept: Boolean(r.precept),
            byAppointment: Boolean(r.byAppointment),
            note: r.note || undefined,
          }
        }),
    }))
    .map((c) => ({ ...c, hasHours: c.entries.length > 0 }))

  return (
    <>
      <p className="bg-gold-bright px-4 py-1.5 text-center text-sm font-semibold text-ink">
        {preview ? `Vista de prueba para el ${preview}. ` : ''}Contenido de formación; no es documento oficial de la Iglesia.
      </p>
      <SiteHeader />
      <main id="contenido" tabIndex={-1}>
        <h1 className="sr-only">Hagamos Oración: formación católica, año litúrgico y horarios de la Diócesis de El Paso</h1>
        {slides.length > 0 && (
          <section className="relative isolate overflow-hidden bg-ink pb-12 pt-8 md:pb-20 md:pt-12">
            <div className="mx-auto max-w-6xl px-4">
              <Carousel slides={slides} />
            </div>
          </section>
        )}

        <LiturgicalSection today={today} sunday={isSunday(today)} celebrations={celebrations} showHint={await canSeeDrafts(payload)} />

        <section id="parroquias" aria-labelledby="parroquias-titulo" className="paper-grain bg-ivory py-14">
          <div className="mx-auto max-w-6xl px-4">
            <p className="eyebrow text-gold-text">Diócesis de El Paso</p>
            <h2 id="parroquias-titulo" className="font-display text-5xl font-bold text-accent md:text-6xl">
              Encuentra tu parroquia
            </h2>
            <p className="mt-3 max-w-2xl text-lg text-charcoal/85">Busca por lo que necesitas, por el día y por el idioma, o escribe el nombre de tu parroquia, iglesia o misión.</p>
            <div className="mt-10">
              <ChurchFinder churches={finderChurches} todayDow={todayDow} total={churches.length} />
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  )
}
