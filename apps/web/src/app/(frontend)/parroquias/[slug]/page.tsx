import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { CHURCH_TYPE_LABELS, LANGUAGE_LABELS, SCHEDULE_KINDS, ZONE_LABELS } from '@/collections/Churches'
import { directionsUrl, getChurchBySlug, scheduleLines, telHref } from '@/lib/churches'
import { groupSchedules, type ScheduleRow } from '@/lib/horarios'
import { FacetPattern } from '@/components/site/FacetPattern'
import { SiteFooter } from '@/components/site/Footer'
import { SiteHeader } from '@/components/site/Header'

export const dynamic = 'force-dynamic'

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props) {
  const { slug } = await params
  const c = await getChurchBySlug(await getPayload({ config: await config }), slug)
  return { title: c ? `${c.name} · Hagamos Oración` : 'Hagamos Oración' }
}

export default async function ChurchPage({ params }: Props) {
  const { slug } = await params
  const payload = await getPayload({ config: await config })
  const c = await getChurchBySlug(payload, slug)
  if (!c) notFound()

  const dir = directionsUrl(c)
  const tel = telHref(c.phone)
  const lines = scheduleLines(c.scheduleText)
  const rows: ScheduleRow[] = (c.schedules ?? []).map((r) => ({
    kind: r.kind,
    days: (r.days ?? []) as ScheduleRow['days'],
    frequency: (r.frequency ?? 'ALL') as ScheduleRow['frequency'],
    startTime: r.startTime ?? undefined,
    endTime: r.endTime ?? undefined,
    language: (r.language ?? undefined) as ScheduleRow['language'],
    precept: Boolean(r.precept),
    byAppointment: Boolean(r.byAppointment),
    note: r.note ?? undefined,
  }))
  const SECTION_TITLE = { MASS: 'Misas', CONFESSION: 'Confesiones', ADORATION: 'Adoración eucarística', HOLY_HOUR: 'Hora santa', OTHER: 'Otros avisos y devociones' } as const
  const sections = SCHEDULE_KINDS.map((k) => ({ kind: k, groups: groupSchedules(rows.filter((r) => r.kind === k)) })).filter((s) => s.groups.length > 0)
  const verified = c.lastVerifiedAt ? new Intl.DateTimeFormat('es-MX', { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(c.lastVerifiedAt)) : null

  return (
    <>
      {!c.published && <p className="bg-gold-bright px-4 py-1.5 text-center text-sm font-semibold text-ink">Vista previa: esta iglesia no está publicada. El público no la vería.</p>}
      <SiteHeader />
      <main>
        <section className="relative isolate overflow-hidden bg-marian text-ivory">
          <FacetPattern className="absolute inset-0 -z-10 h-full w-full opacity-40" />
          <div className="mx-auto max-w-6xl px-4 py-12 md:py-14">
            <nav aria-label="Ruta" className="text-sm text-ivory/80">
              <Link href="/" className="underline-offset-4 hover:underline">Inicio</Link> <span aria-hidden="true">›</span>{' '}
              <Link href="/parroquias" className="underline-offset-4 hover:underline">Encuentra tu parroquia</Link> <span aria-hidden="true">›</span>{' '}
              <span aria-current="page">{c.name}</span>
            </nav>
            <p className="eyebrow mt-6 text-gold-bright">{CHURCH_TYPE_LABELS[c.type]}{c.zone ? ` · ${ZONE_LABELS[c.zone]}` : ''}</p>
            <h1 className="font-display text-5xl font-bold leading-[0.98] md:text-7xl">{c.name}</h1>
          </div>
        </section>

        <section className="bg-ivory py-12">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 lg:grid-cols-[20rem_minmax(0,1fr)]">
            <aside aria-labelledby="datos" className="self-start border-2 border-marian bg-white" style={{ borderTop: '6px solid #b89b5e' }}>
              <h2 id="datos" className="px-5 pt-4 font-display text-3xl font-bold text-marian">Datos</h2>
              <dl className="space-y-4 px-5 pb-5 pt-2">
                <div>
                  <dt className="eyebrow text-gold-text">Dirección</dt>
                  <dd>{c.address ? <>{c.address}<br />{[c.city, `TX ${c.postalCode ?? ''}`.trim()].filter(Boolean).join(', ')}</> : <span className="text-charcoal/70">No disponible</span>}{c.poBox && <><br />Apartado postal: {c.poBox}</>}</dd>
                </div>
                <div>
                  <dt className="eyebrow text-gold-text">Teléfono</dt>
                  <dd>{tel && c.phone ? <a href={tel} className="font-semibold text-marian underline">{c.phone}</a> : <span className="text-charcoal/70">No disponible</span>}</dd>
                </div>
                {c.pastor && (
                  <div>
                    <dt className="eyebrow text-gold-text">Párroco o administrador</dt>
                    <dd>{c.pastor}</dd>
                  </div>
                )}
                {c.website && (
                  <div>
                    <dt className="eyebrow text-gold-text">Sitio web</dt>
                    <dd><a href={c.website} target="_blank" rel="noopener noreferrer" className="font-semibold text-marian underline">Visitar sitio<span className="sr-only"> (se abre en otra pestaña)</span></a></dd>
                  </div>
                )}
                {dir ? (
                  <a href={dir} target="_blank" rel="noopener noreferrer" className="inline-block rounded bg-marian px-5 py-3 font-bold text-ivory hover:bg-ink">Cómo llegar <span aria-hidden="true">↗</span><span className="sr-only"> (se abre en otra pestaña)</span></a>
                ) : (
                  <p className="text-sm text-charcoal/70">Sin dirección registrada, por eso no hay botón de "Cómo llegar".</p>
                )}
              </dl>
            </aside>

            <article aria-labelledby="horarios">
              <h2 id="horarios" className="font-display text-4xl font-bold text-marian">Horarios</h2>
              {sections.length > 0 ? (
                <div className="mt-6 space-y-8">
                  {sections.map((sec) => (
                    <section key={sec.kind} aria-labelledby={`h-${sec.kind}`}>
                      <h3 id={`h-${sec.kind}`} className="font-display text-3xl font-bold text-marian">{SECTION_TITLE[sec.kind]}</h3>
                      <ul className="mt-3 divide-y divide-marian/15 border-y border-marian/15">
                        {sec.groups.map((g, i) => (
                          <li key={i} className="grid gap-1 py-3 sm:grid-cols-[13rem_1fr]">
                            <p className="font-semibold text-marian first-letter:uppercase">{g.days || 'Aviso'}</p>
                            <div>
                              {g.times.length > 0 && (
                                <ul className="flex flex-wrap gap-x-5 gap-y-1">
                                  {g.times.map((t, j) => (
                                    <li key={j}>
                                      <span className="font-semibold">{t.time}</span>
                                      {t.language && <span className="text-charcoal/80"> · {LANGUAGE_LABELS[t.language]}</span>}
                                      {t.precept && <span className="ml-2 rounded bg-marian px-2 py-0.5 text-xs font-semibold uppercase tracking-wider text-ivory">Precepto</span>}
                                    </li>
                                  ))}
                                </ul>
                              )}
                              {g.byAppointment && <p className="text-sm text-charcoal/80">También con cita: llama a la oficina.</p>}
                              {g.note && <p className="text-sm text-charcoal/80">{g.note}</p>}
                            </div>
                          </li>
                        ))}
                      </ul>
                    </section>
                  ))}
                </div>
              ) : lines.length > 0 ? (
                <ul className="mt-5 space-y-2 border-l-4 border-gold pl-5 text-lg">
                  {lines.map((l, i) => <li key={i}>{l}</li>)}
                </ul>
              ) : (
                <p className="mt-5 text-charcoal/80">Esta iglesia todavía no tiene horarios cargados. Llama a la parroquia para confirmarlos.</p>
              )}
              {sections.length > 0 && lines.length > 0 && (
                <details className="mt-8 max-w-[68ch] border border-marian/25 bg-white">
                  <summary className="cursor-pointer px-4 py-3 font-semibold text-marian">Ver el texto original de la diócesis</summary>
                  <ul className="space-y-1 px-4 pb-4 text-sm text-charcoal/85">{lines.map((l, i) => <li key={i}>{l}</li>)}</ul>
                </details>
              )}
              <p className="mt-8 max-w-[68ch] rounded border-2 border-dashed border-gold-text px-4 py-3 text-sm" role="note">
                <strong>Confirma antes de ir.</strong> Los horarios aparecen tal como los publicó la diócesis y pueden cambiar. {c.source ? `Fuente: ${c.source}.` : ''}{' '}
                {verified ? `Última verificación con la iglesia: ${verified}.` : 'Todavía no se han confirmado con la iglesia.'}
              </p>
            </article>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  )
}
