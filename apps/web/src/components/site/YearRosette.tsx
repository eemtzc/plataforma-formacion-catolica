import { COLOR_FILL, SEASON_COLOR, dayIndex, dimmed, longDate, shortDate } from './liturgyTheme'
import type { SeasonSpan } from '@/lib/liturgia'

type Mark = { key: string; label: string; date: string }
type Props = { spans: SeasonSpan[]; today: string; marks: Mark[]; cycleLabel: string; yearLabel: string }

const CX = 200
const CY = 200
const R = 172
const r = 92

const polar = (radius: number, angle: number) => [CX + radius * Math.cos(angle), CY + radius * Math.sin(angle)] as const
const f = (n: number) => n.toFixed(2)

/** Rosetón del año litúrgico: el año completo en círculo, empezando en el Adviento a las 12. */
export function YearRosette({ spans, today, marks, cycleLabel, yearLabel }: Props) {
  const total = spans.reduce((n, s) => n + s.days, 0)
  const start = spans[0].start
  const angleOf = (dayIdx: number) => (dayIdx / total) * Math.PI * 2 - Math.PI / 2
  const currentIdx = spans.findIndex((s) => today >= s.start && today <= s.end)
  const todayAngle = angleOf(dayIndex(start, today) + 0.5)
  const [tx, ty] = polar((R + r) / 2, todayAngle)

  let acc = 0
  const arcs = spans.map((s, i) => {
    const a0 = angleOf(acc)
    const a1 = angleOf(acc + s.days)
    acc += s.days
    const large = a1 - a0 > Math.PI ? 1 : 0
    const [x0, y0] = polar(R, a0)
    const [x1, y1] = polar(R, a1)
    const [x2, y2] = polar(r, a1)
    const [x3, y3] = polar(r, a0)
    const d = `M${f(x0)} ${f(y0)} A${R} ${R} 0 ${large} 1 ${f(x1)} ${f(y1)} L${f(x2)} ${f(y2)} A${r} ${r} 0 ${large} 0 ${f(x3)} ${f(y3)} Z`
    const mid = (a0 + a1) / 2
    const [lx, ly] = polar((R + r) / 2, mid)
    const c = COLOR_FILL[SEASON_COLOR[s.season]]
    return { s, i, d, lx, ly, c, label: s.days > 55 }
  })

  return (
    <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]">
      <svg viewBox="0 0 400 400" className="mx-auto w-full max-w-md" role="img" aria-label={`Rosetón del año litúrgico ${yearLabel}, ${cycleLabel}. Hoy estamos en ${spans[currentIdx]?.label}.`}>
        <circle cx={CX} cy={CY} r={R + 14} fill="#0b1a2f" stroke="#b89b5e" strokeWidth="2" />
        {arcs.map(({ s, i, d, c }) => (
          <path key={`${s.start}-${s.label}`} d={d} style={{ fill: i === currentIdx ? c.bg : dimmed(c.bg) }} stroke="#d4b15a" strokeWidth={i === currentIdx ? 4 : 2.5} strokeLinejoin="round">
            <title>{`${s.label}: ${shortDate(s.start)} al ${shortDate(s.end)}`}</title>
          </path>
        ))}
        {arcs.map(({ s, lx, ly, c, label, i }) =>
          label ? (
            <text key={`t-${s.start}`} x={lx} y={ly} textAnchor="middle" dominantBaseline="middle" fontSize="12" fontWeight="700" fill={c.fg} style={{ fontFamily: 'var(--font-body)' }}>
              {s.label === 'Tiempo Ordinario' ? 'T. Ordinario' : s.label}
            </text>
          ) : null,
        )}
        {/* Marcas de fechas móviles */}
        {marks.map((m) => {
          const [mx, my] = polar(R + 7, angleOf(dayIndex(start, m.date) + 0.5))
          const rose = m.key === 'gaudete' || m.key === 'laetare'
          return (
            <rect key={m.key} x={mx - 5} y={my - 5} width="10" height="10" transform={`rotate(45 ${f(mx)} ${f(my)})`} fill={rose ? '#b5527a' : '#d4b15a'} stroke="#0b1a2f" strokeWidth="1.5">
              <title>{`${m.label}: ${shortDate(m.date)}`}</title>
            </rect>
          )
        })}
        {/* Hoy */}
        <circle cx={f(tx)} cy={f(ty)} r="11" fill="#d4b15a" stroke="#0b1a2f" strokeWidth="3" />
        <circle cx={f(tx)} cy={f(ty)} r="3.5" fill="#0b1a2f" />
        {/* Centro */}
        <circle cx={CX} cy={CY} r={r - 8} fill="#0b1a2f" stroke="#b89b5e" strokeWidth="2.5" />
        <text x={CX} y={CY - 28} textAnchor="middle" fontSize="12" letterSpacing="2.5" fill="#d4b15a" style={{ fontFamily: 'var(--font-body)', fontWeight: 600 }}>AÑO LITÚRGICO</text>
        <text x={CX} y={CY - 4} textAnchor="middle" fontSize="22" fontWeight="700" fill="#f8f5ee" style={{ fontFamily: 'var(--font-display)' }}>{yearLabel}</text>
        <text x={CX} y={CY + 26} textAnchor="middle" fontSize="19" fontWeight="700" fill="#f8f5ee" style={{ fontFamily: 'var(--font-display)' }}>{cycleLabel}</text>
      </svg>

      <div className="text-ivory">
        <h3 className="font-display text-3xl font-bold">Cómo leer el rosetón</h3>
        <ul className="mt-4 space-y-2 text-ivory/90">
          <li>El año empieza arriba, en el primer domingo de Adviento, y avanza como las manecillas del reloj.</li>
          <li>
            <span className="font-semibold text-gold-bright">El punto dorado es hoy</span> ({longDate(today)}). El tiempo en curso se ve más brillante.
          </li>
          <li>Los rombos del borde marcan fechas móviles:</li>
        </ul>
        <ul className="mt-2 grid gap-1 pl-4 text-sm text-ivory/85">
          {marks.map((m) => (
            <li key={m.key} className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 shrink-0 rotate-45 border border-ink" style={{ background: m.key === 'gaudete' || m.key === 'laetare' ? '#b5527a' : '#d4b15a' }} aria-hidden="true" />
              {m.label}: {shortDate(m.date)}
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
