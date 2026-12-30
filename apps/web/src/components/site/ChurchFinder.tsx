'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'

export type Kind = 'MASS' | 'CONFESSION' | 'ADORATION' | 'HOLY_HOUR'
export type FinderEntry = {
  kind: Kind
  dayIdx: number[] // 0 = domingo … 6 = sábado
  days: string // texto ya armado: "domingo", "de lunes a viernes", "el último viernes del mes"
  time: string // "5:00 p. m." o "" si falta la hora
  lang?: string // ES | EN | BI | LA | OTHER
  langLabel?: string
  precept: boolean
  byAppointment: boolean
  note?: string
}
export type FinderChurch = {
  id: number | string
  name: string
  slug: string
  typeLabel: string
  city?: string
  address?: string
  phone?: string
  tel?: string
  directions?: string
  entries: FinderEntry[]
  hasHours: boolean // true si la iglesia ya tiene horarios estructurados
}

const KINDS: { id: Kind; label: string; hint: string }[] = [
  { id: 'MASS', label: 'Misas', hint: 'Horarios por día, de precepto y entre semana' },
  { id: 'CONFESSION', label: 'Confesiones', hint: 'Días y horas de cada iglesia' },
  { id: 'ADORATION', label: 'Adoración Eucarística', hint: 'Exposición del Santísimo' },
  { id: 'HOLY_HOUR', label: 'Hora Santa', hint: 'Oración ante el Santísimo' },
]
const WHEN = [
  { id: 'today', label: 'Hoy' },
  { id: 'tomorrow', label: 'Mañana' },
  { id: 'sunday', label: 'Este domingo' },
  { id: 'any', label: 'Cualquier día' },
]
// Cada tarjeta muestra como máximo estas horas; el resto se ve en la ficha de la iglesia.
const MAX_TIMES = 4
const LANGS = [
  { id: 'any', label: 'Cualquiera' },
  { id: 'ES', label: 'Español' },
  { id: 'EN', label: 'English' },
  { id: 'BI', label: 'Bilingüe' },
  { id: 'OTHER', label: 'Otro' },
]
const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`rounded-full border-2 px-4 py-2 font-semibold transition-colors ${active ? 'border-marian bg-marian text-ivory' : 'border-marian/40 bg-white text-marian hover:border-marian'}`}
    >
      {children}
    </button>
  )
}

export function ChurchFinder({ churches, todayDow, total }: { churches: FinderChurch[]; todayDow: number; total: number }) {
  const [kind, setKind] = useState<Kind>('MASS')
  const [when, setWhen] = useState('today')
  const [lang, setLang] = useState('any')
  const [q, setQ] = useState('')

  const dayFilter = when === 'today' ? todayDow : when === 'tomorrow' ? (todayDow + 1) % 7 : when === 'sunday' ? 0 : null

  const matchesQuery = (c: FinderChurch) => !q.trim() || norm(`${c.name} ${c.city ?? ''}`).includes(norm(q))
  const pending = useMemo(() => churches.filter((c) => !c.hasHours && matchesQuery(c)), [churches, q]) // eslint-disable-line react-hooks/exhaustive-deps

  const results = useMemo(
    () =>
      churches
        .filter((c) => c.hasHours)
        .filter((c) => !q.trim() || norm(`${c.name} ${c.city ?? ''}`).includes(norm(q)))
        .map((c) => {
          const hits = c.entries.filter(
            (e) => e.kind === kind && (dayFilter === null || e.dayIdx.includes(dayFilter)) && (lang === 'any' || kind !== 'MASS' || e.lang === lang),
          )
          // Junta las horas que comparten el mismo texto de días.
          const groups: { days: string; note?: string; byAppointment: boolean; times: FinderEntry[] }[] = []
          for (const e of hits) {
            const g = groups.find((x) => x.days === e.days && x.note === e.note && x.byAppointment === e.byAppointment)
            if (g) g.times.push(e)
            else groups.push({ days: e.days, note: e.note, byAppointment: e.byAppointment, times: [e] })
          }
          // Recorta a MAX_TIMES horas para que todas las tarjetas midan parecido.
          let left = MAX_TIMES
          const shown: typeof groups = []
          for (const g of groups) {
            if (left <= 0) break
            shown.push({ ...g, times: g.times.slice(0, left) })
            left -= g.times.length
          }
          const more = hits.length - shown.reduce((n, g) => n + g.times.length, 0)
          return { ...c, groups: shown, more }
        })
        .filter((c) => c.groups.length > 0),
    [churches, kind, dayFilter, lang, q],
  )

  return (
    <div>
      <fieldset>
        <legend className="eyebrow mb-3 text-gold-text">1. ¿Qué buscas?</legend>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {KINDS.map((k) => (
            <button
              key={k.id}
              type="button"
              aria-pressed={kind === k.id}
              onClick={() => setKind(k.id)}
              className={`border-2 p-4 text-left transition-colors ${kind === k.id ? 'border-gold bg-marian text-ivory' : 'border-marian/30 bg-white text-marian hover:border-marian'}`}
              style={{ clipPath: 'polygon(0 0, calc(100% - 18px) 0, 100% 18px, 100% 100%, 0 100%)' }}
            >
              <span className="block font-display text-2xl font-bold">{k.label}</span>
              <span className={`block text-sm ${kind === k.id ? 'text-ivory/85' : 'text-charcoal/75'}`}>{k.hint}</span>
            </button>
          ))}
        </div>
      </fieldset>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <fieldset>
          <legend className="eyebrow mb-3 text-gold-text">2. ¿Cuándo?</legend>
          <div className="flex flex-wrap gap-2">
            {WHEN.map((w) => (
              <Chip key={w.id} active={when === w.id} onClick={() => setWhen(w.id)}>
                {w.label}
              </Chip>
            ))}
          </div>
        </fieldset>
        <fieldset disabled={kind !== 'MASS'} className={kind !== 'MASS' ? 'opacity-50' : ''}>
          <legend className="eyebrow mb-3 text-gold-text">3. Idioma de la misa</legend>
          <div className="flex flex-wrap gap-2">
            {LANGS.map((l) => (
              <Chip key={l.id} active={lang === l.id} onClick={() => setLang(l.id)}>
                {l.label}
              </Chip>
            ))}
          </div>
        </fieldset>
      </div>

      <div className="mt-6">
        <label htmlFor="q" className="eyebrow mb-2 block text-gold-text">
          O busca por nombre o ciudad
        </label>
        <input id="q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nombre de la parroquia, iglesia o misión" className="w-full max-w-xl rounded border-2 border-marian/40 bg-white px-4 py-3 text-marian placeholder:text-charcoal/60" />
      </div>

      <p className="mt-8 rounded border-2 border-dashed border-gold-text px-4 py-3 text-sm text-charcoal" role="note">
        Los horarios se buscan entre las {churches.filter((c) => c.hasHours).length} iglesias con información ya verificada, de {total} registradas. Las demás aparecen abajo y se suman a la búsqueda conforme se verifica su información.
      </p>

      <h3 className="mt-6 font-display text-2xl font-bold text-marian" aria-live="polite">
        {results.length === 0 ? 'Ninguna coincidencia' : `${results.length} ${results.length === 1 ? 'resultado' : 'resultados'}`}
      </h3>
      {results.length === 0 && when !== 'any' && <p className="mt-2 text-charcoal/85">No hay horarios para ese día con estos filtros. Prueba con «Cualquier día».</p>}
      <ul className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {results.map((c) => (
          <li key={c.id} className="flex flex-col border-2 border-marian/25 bg-white p-5" style={{ borderTop: '6px solid #b89b5e' }}>
            <p className="eyebrow text-gold-text">
              {c.typeLabel}
              {c.city ? ` · ${c.city}` : ''}
            </p>
            <h4 className="font-display text-2xl font-bold text-marian">
              <Link href={`/parroquias/${c.slug}`} className="underline-offset-4 hover:underline">{c.name}</Link>
            </h4>
            <p className="text-sm text-charcoal/80">{c.address ?? 'Dirección no disponible'}</p>
            {c.tel && c.phone && (
              <p className="text-sm"><a href={c.tel} className="font-semibold text-marian underline">{c.phone}</a></p>
            )}
            <ul className="mt-3 space-y-2">
              {c.groups.map((g, i) => (
                <li key={i}>
                  <p className="font-semibold text-marian first-letter:uppercase">{g.days || 'Aviso'}</p>
                  <ul className="flex flex-wrap gap-x-4 gap-y-1">
                    {g.times.map((t, j) => (
                      <li key={j}>
                        {t.time || <span className="text-charcoal/70">Hora por confirmar</span>}
                        {t.langLabel && <span className="text-charcoal/80"> · {t.langLabel}</span>}
                        {t.precept && <span className="ml-2 rounded bg-marian px-2 py-0.5 text-xs font-semibold uppercase tracking-wider text-ivory">Precepto</span>}
                      </li>
                    ))}
                  </ul>
                  {g.byAppointment && <p className="text-sm text-charcoal/80">También con cita: llama a la oficina.</p>}
                  {g.note && <p className="text-sm text-charcoal/80">{g.note}</p>}
                </li>
              ))}
              {c.more > 0 && <li className="text-sm font-semibold text-marian">y {c.more} {c.more === 1 ? 'horario más' : 'horarios más'}</li>}
            </ul>
            <div className="mt-auto flex flex-wrap gap-2 pt-3">
              <Link href={`/parroquias/${c.slug}`} className="rounded bg-marian px-4 py-2 text-sm font-bold text-ivory hover:bg-ink">Ver todos los horarios</Link>
              {c.directions && (
                <a href={c.directions} target="_blank" rel="noopener noreferrer" className="rounded border-2 border-marian px-4 py-2 text-sm font-semibold text-marian hover:bg-marian hover:text-ivory">
                  Cómo llegar<span className="sr-only"> (se abre en otra pestaña)</span>
                </a>
              )}
            </div>
          </li>
        ))}
      </ul>

      {pending.length > 0 && (
        <details className="mt-10 border-t-2 border-marian/20 pt-6" open={Boolean(q.trim())}>
          <summary className="cursor-pointer font-display text-2xl font-bold text-marian">
            Iglesias con horarios por verificar ({pending.length})
          </summary>
          <p className="mt-2 max-w-2xl text-charcoal/85">Todavía no tenemos sus horarios confirmados. Llama a la oficina o consulta su ficha.</p>
          <ul className="mt-4 grid gap-x-8 gap-y-3 md:grid-cols-2 lg:grid-cols-3">
            {pending.map((c) => (
              <li key={c.id} className="border-b border-marian/15 pb-3">
                <p className="text-sm text-gold-text">{c.typeLabel}{c.city ? `, ${c.city}` : ''}</p>
                <p className="font-display text-xl font-bold leading-tight text-marian">
                  <Link href={`/parroquias/${c.slug}`} className="underline-offset-4 hover:underline">{c.name}</Link>
                </p>
                <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                  {c.tel && c.phone && <a href={c.tel} className="font-semibold text-marian underline">{c.phone}</a>}
                  {c.directions && (
                    <a href={c.directions} target="_blank" rel="noopener noreferrer" className="font-semibold text-marian underline">
                      Cómo llegar<span className="sr-only"> (se abre en otra pestaña)</span>
                    </a>
                  )}
                </p>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  )
}
