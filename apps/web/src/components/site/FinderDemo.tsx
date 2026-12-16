'use client'

import { useMemo, useState } from 'react'

// DATOS DE EJEMPLO: no son iglesias ni horarios reales. Solo muestran cómo se sentirá el buscador.
type Kind = 'mass' | 'confession' | 'adoration' | 'holyhour'
type Lang = 'es' | 'en' | 'bi' | 'other'
type Entry = { kind: Kind; days: number[]; time: string; lang?: Lang; precept?: boolean }
type Church = { name: string; type: string; address: string; entries: Entry[] }

const DEMO: Church[] = [
  { name: 'Iglesia de ejemplo A', type: 'Parroquia', address: 'Calle de ejemplo 100', entries: [
    { kind: 'mass', days: [0], time: '9:00 a. m.', lang: 'es', precept: true },
    { kind: 'mass', days: [0], time: '12:00 p. m.', lang: 'en', precept: true },
    { kind: 'mass', days: [1, 2, 3, 4, 5], time: '7:00 a. m.', lang: 'es' },
    { kind: 'confession', days: [6], time: '3:00 – 4:00 p. m.' },
  ] },
  { name: 'Iglesia de ejemplo B', type: 'Misión', address: 'Avenida de ejemplo 200', entries: [
    { kind: 'mass', days: [0], time: '10:30 a. m.', lang: 'bi', precept: true },
    { kind: 'holyhour', days: [4], time: '6:00 – 7:00 p. m.' },
    { kind: 'confession', days: [4], time: '5:00 – 5:45 p. m.' },
  ] },
  { name: 'Iglesia de ejemplo C', type: 'Parroquia', address: 'Camino de ejemplo 300', entries: [
    { kind: 'mass', days: [0, 6], time: '6:00 p. m.', lang: 'es', precept: true },
    { kind: 'mass', days: [2], time: '8:00 a. m.', lang: 'other' },
    { kind: 'adoration', days: [5], time: '8:00 a. m. – 12:00 p. m.' },
  ] },
]

const KINDS: { id: Kind; label: string; hint: string }[] = [
  { id: 'mass', label: 'Misas', hint: 'Horarios por día, de precepto y entre semana' },
  { id: 'confession', label: 'Confesiones', hint: 'Días y horas de cada iglesia' },
  { id: 'adoration', label: 'Adoración eucarística', hint: 'Exposición del Santísimo' },
  { id: 'holyhour', label: 'Hora santa', hint: 'Oración dirigida ante el Santísimo' },
]
const WHEN = [
  { id: 'any', label: 'Cualquier día' },
  { id: 'today', label: 'Hoy' },
  { id: 'tomorrow', label: 'Mañana' },
  { id: 'sunday', label: 'Este domingo' },
]
const LANGS: { id: Lang | 'any'; label: string }[] = [
  { id: 'any', label: 'Cualquiera' },
  { id: 'es', label: 'Español' },
  { id: 'en', label: 'English' },
  { id: 'bi', label: 'Bilingüe' },
  { id: 'other', label: 'Otro' },
]
const DAY = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']
const LANG_NAME: Record<Lang, string> = { es: 'Español', en: 'English', bi: 'Bilingüe', other: 'Otro idioma' }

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

export function FinderDemo({ todayDow }: { todayDow: number }) {
  const [kind, setKind] = useState<Kind>('mass')
  const [when, setWhen] = useState('any')
  const [lang, setLang] = useState<Lang | 'any'>('any')
  const [q, setQ] = useState('')

  const dayFilter = when === 'today' ? todayDow : when === 'tomorrow' ? (todayDow + 1) % 7 : when === 'sunday' ? 0 : null

  const results = useMemo(
    () =>
      DEMO.filter((c) => c.name.toLowerCase().includes(q.trim().toLowerCase()))
        .map((c) => ({
          ...c,
          hits: c.entries.filter(
            (e) => e.kind === kind && (dayFilter === null || e.days.includes(dayFilter)) && (lang === 'any' || kind !== 'mass' || e.lang === lang),
          ),
        }))
        .filter((c) => c.hits.length > 0),
    [kind, dayFilter, lang, q],
  )

  return (
    <div>
      <fieldset>
        <legend className="eyebrow mb-3 text-gold-text">1. ¿Qué buscas?</legend>
        <div className="grid gap-3 sm:grid-cols-3">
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
        <fieldset disabled={kind !== 'mass'} className={kind !== 'mass' ? 'opacity-50' : ''}>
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
          O busca por nombre
        </label>
        <input id="q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nombre de la parroquia, iglesia o misión" className="w-full max-w-xl rounded border-2 border-marian/40 bg-white px-4 py-3 text-marian placeholder:text-charcoal/60" />
      </div>

      <p className="mt-8 rounded border-2 border-dashed border-gold-text px-4 py-3 text-sm text-charcoal" role="note">
        <strong>Ejemplo.</strong> Estas iglesias y horarios son inventados para probar el diseño. No son datos reales.
      </p>

      <h3 className="mt-6 font-display text-2xl font-bold text-marian" aria-live="polite">
        {results.length === 0 ? 'Ninguna coincidencia' : `${results.length} ${results.length === 1 ? 'resultado' : 'resultados'}`}
      </h3>
      <ul className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {results.map((c) => (
          <li key={c.name} className="border-2 border-marian/25 bg-white p-5" style={{ borderTop: '6px solid #b89b5e' }}>
            <p className="eyebrow text-gold-text">{c.type}</p>
            <h4 className="font-display text-2xl font-bold text-marian">{c.name}</h4>
            <p className="text-sm text-charcoal/80">{c.address}</p>
            <ul className="mt-3 space-y-1">
              {c.hits.map((h, i) => (
                <li key={i} className="text-base">
                  <span className="font-semibold text-marian">{h.days.map((d) => DAY[d]).join(', ')}</span> · {h.time}
                  {h.lang && <span className="text-charcoal/80"> · {LANG_NAME[h.lang]}</span>}
                  {h.precept && <span className="ml-2 rounded bg-marian px-2 py-0.5 text-xs font-semibold uppercase tracking-wider text-ivory">Precepto</span>}
                </li>
              ))}
            </ul>
            <button type="button" disabled className="mt-4 rounded border-2 border-marian/40 px-4 py-2 text-sm font-semibold text-marian/70" title="Se activará con las direcciones reales">
              Cómo llegar
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
