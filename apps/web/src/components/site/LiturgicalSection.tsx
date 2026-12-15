import { dayInfo, liturgicalYearOf, movableMarks, seasonsOfYear } from '@/lib/liturgia'
import { FacetPattern } from './FacetPattern'
import { COLOR_FILL, READINGS_URL, longDate } from './liturgyTheme'
import { YearRosette } from './YearRosette'
import { YearStrip } from './YearStrip'

/** Sección del año litúrgico: banda del día + franja del año + rosetón desplegable. `today` = AAAA-MM-DD (El Paso). */
export function LiturgicalSection({ today }: { today: string }) {
  const day = dayInfo(today)
  const ly = liturgicalYearOf(today)
  const spans = seasonsOfYear(ly)
  const marks = movableMarks(ly)
  const fill = COLOR_FILL[day.color ?? 'WHITE']
  const yearLabel = `${ly}–${ly + 1}`
  const cycleLabel = `Ciclo ${day.sundayCycle}`

  return (
    <section id="liturgia" aria-labelledby="liturgia-titulo" className="bg-marian text-ivory">
      <div className="mx-auto grid max-w-6xl px-4 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        {/* Faceta del color litúrgico */}
        <div className="relative isolate flex min-h-[19rem] items-end overflow-hidden p-8 md:p-10" style={{ background: fill.bg, color: fill.fg }}>
          <FacetPattern className="absolute inset-0 -z-10 h-full w-full" />
          <div className="rise" style={{ ['--i' as string]: 0 }}>
            <p className="eyebrow">Tiempo litúrgico</p>
            <h2 id="liturgia-titulo" className="font-display text-6xl font-bold leading-[0.95] md:text-7xl">
              {day.seasonName}
            </h2>
            <p className="mt-4 flex items-center gap-2 text-lg font-semibold">
              <span className="h-3.5 w-3.5 rotate-45 border-2" style={{ borderColor: fill.fg, background: day.color === 'WHITE' ? '#d4b15a' : 'transparent' }} aria-hidden="true" />
              {day.colorName ? `Color litúrgico: ${day.colorName}` : 'Sin color propio este día'}
            </p>
          </div>
        </div>

        {/* El día */}
        <div className="flex flex-col justify-center gap-5 py-8 pl-0 md:py-10 md:pl-10">
          <p className="eyebrow rise text-gold-bright" style={{ ['--i' as string]: 1 }}>
            {longDate(today)}
          </p>
          <h3 className="rise font-display text-4xl font-bold leading-tight md:text-5xl" style={{ ['--i' as string]: 2 }}>
            {day.title}
          </h3>
          <ul className="rise flex flex-wrap gap-3" style={{ ['--i' as string]: 3 }}>
            <li className="rounded border-2 border-gold px-3 py-1 font-semibold">Ciclo dominical {day.sundayCycle}</li>
            <li className={`rounded border-2 px-3 py-1 font-semibold ${day.ferialApplies ? 'border-gold' : 'border-gold/50 text-ivory/80'}`}>
              Ciclo ferial {day.ferialCycle}
              {!day.ferialApplies && <span className="ml-2 text-sm font-normal">(rige en Tiempo Ordinario)</span>}
            </li>
          </ul>
          <div className="rise flex flex-wrap items-center gap-4" style={{ ['--i' as string]: 4 }}>
            <a href={READINGS_URL} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded bg-gold-bright px-5 py-3 font-bold text-ink hover:bg-ivory">
              Lecturas de hoy
              <span aria-hidden="true">↗</span>
              <span className="sr-only">(se abre en otra pestaña, sitio de la USCCB)</span>
            </a>
            <span className="text-sm text-ivory/75">Se leen en el sitio de la USCCB.</span>
          </div>
        </div>
      </div>

      {/* El año completo */}
      <div className="border-t-2 border-gold">
        <div className="mx-auto max-w-6xl px-4 py-8">
          <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="font-display text-3xl font-bold">El año litúrgico {yearLabel}</h3>
            <p className="text-sm text-ivory/75">Se calcula automáticamente. Aún no incluye fiestas de santos.</p>
          </div>
          <YearStrip spans={spans} today={today} />

          <details className="group mt-8">
            <summary className="inline-flex cursor-pointer list-none items-center gap-2 rounded border-2 border-gold px-5 py-3 font-semibold hover:bg-gold hover:text-ink">
              <span className="group-open:hidden">Ver el año litúrgico completo</span>
              <span className="hidden group-open:inline">Ocultar el rosetón</span>
              <span aria-hidden="true" className="transition-transform group-open:rotate-45">◆</span>
            </summary>
            <div className="mt-8">
              <YearRosette spans={spans} today={today} marks={marks} cycleLabel={cycleLabel} yearLabel={yearLabel} />
            </div>
          </details>
        </div>
      </div>
    </section>
  )
}
