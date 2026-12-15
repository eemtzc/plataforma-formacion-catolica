import { COLOR_FILL, SEASON_COLOR, dayIndex, dimmed, shortDate } from './liturgyTheme'
import type { SeasonSpan } from '@/lib/liturgia'

type Props = { spans: SeasonSpan[]; today: string }

/** Franja del año litúrgico: cada tiempo proporcional a sus días, con hoy marcado. */
export function YearStrip({ spans, today }: Props) {
  const total = spans.reduce((n, s) => n + s.days, 0)
  const pos = ((dayIndex(spans[0].start, today) + 0.5) / total) * 100
  const currentIdx = spans.findIndex((s) => today >= s.start && today <= s.end)

  return (
    <div>
      <div className="relative pt-9">
        <div className="absolute top-0 z-10 -translate-x-1/2" style={{ left: `${pos}%` }}>
          <div className="flex flex-col items-center">
            <span className="rounded bg-gold-bright px-2 py-0.5 text-xs font-bold uppercase tracking-wider text-ink">Hoy</span>
            <span className="-mt-px h-3 w-3 rotate-45 border-b-2 border-r-2 border-gold-bright bg-gold-bright" aria-hidden="true" />
          </div>
        </div>
        <div className="flex h-12 w-full overflow-hidden border-2 border-gold" role="img" aria-label={`Año litúrgico: ${spans.map((s) => `${s.label} del ${shortDate(s.start)} al ${shortDate(s.end)}`).join('; ')}. Hoy estamos en ${spans[currentIdx]?.label}.`}>
          {spans.map((s, i) => {
            const c = COLOR_FILL[SEASON_COLOR[s.season]]
            return (
              <div
                key={`${s.start}-${s.label}`}
                style={{ flexGrow: s.days, flexBasis: 0, background: i === currentIdx ? c.bg : dimmed(c.bg), color: c.fg }}
                className={`grid min-w-0 place-items-center border-r-2 border-gold px-1 text-xs font-semibold last:border-r-0 ${i === currentIdx ? 'ring-2 ring-inset ring-gold-bright' : ''}`}
                title={`${s.label}: ${shortDate(s.start)} al ${shortDate(s.end)}`}
              >
                <span className="hidden truncate sm:block">{s.days > 40 ? s.label : ''}</span>
              </div>
            )
          })}
        </div>
      </div>

      <ol className="mt-5 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2 lg:grid-cols-4">
        {spans.map((s, i) => {
          const c = COLOR_FILL[SEASON_COLOR[s.season]]
          return (
            <li key={`${s.start}-${s.label}`} className={`flex items-start gap-3 ${i === currentIdx ? 'font-semibold text-gold-bright' : 'text-ivory/85'}`}>
              <span className="mt-1.5 h-3 w-3 shrink-0 rotate-45 border border-gold" style={{ background: c.bg }} aria-hidden="true" />
              <span>
                {s.label}
                <span className="block font-normal text-ivory/70">
                  {shortDate(s.start)} – {shortDate(s.end)}
                  {i === currentIdx ? ' · estamos aquí' : ''}
                </span>
              </span>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
