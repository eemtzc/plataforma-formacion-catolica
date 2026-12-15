'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useCallback, useEffect, useRef, useState } from 'react'

export type Slide = { id: number | string; title: string; src: string; alt: string; link?: string | null }

const INTERVAL_MS = 7000

export function Carousel({ slides }: { slides: Slide[] }) {
  const track = useRef<HTMLDivElement>(null)
  const [index, setIndex] = useState(0)
  const [playing, setPlaying] = useState(true)
  const [held, setHeld] = useState(false) // el cursor o el foco están sobre el carrusel
  const [reduced, setReduced] = useState(false)
  const many = slides.length > 1

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    setReduced(mq.matches)
    if (mq.matches) setPlaying(false)
    const on = () => setReduced(mq.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])

  const goTo = useCallback(
    (i: number) => {
      const el = track.current
      if (!el) return
      const n = (i + slides.length) % slides.length
      el.scrollTo({ left: n * el.clientWidth, behavior: reduced ? 'auto' : 'smooth' })
      setIndex(n)
    },
    [slides.length, reduced],
  )

  // Mantiene el índice al deslizar con el dedo o la rueda.
  const onScroll = () => {
    const el = track.current
    if (!el) return
    const i = Math.round(el.scrollLeft / el.clientWidth)
    if (i !== index) setIndex(i)
  }

  useEffect(() => {
    if (!many || !playing || held || reduced) return
    const t = window.setInterval(() => goTo(index + 1), INTERVAL_MS)
    return () => window.clearInterval(t)
  }, [many, playing, held, reduced, index, goTo])

  return (
    <section
      aria-roledescription="carrusel"
      aria-label="Anuncios"
      className="relative"
      onMouseEnter={() => setHeld(true)}
      onMouseLeave={() => setHeld(false)}
      onFocusCapture={() => setHeld(true)}
      onBlurCapture={() => setHeld(false)}
    >
      <div
        ref={track}
        onScroll={onScroll}
        tabIndex={0}
        aria-live={playing && !held ? 'off' : 'polite'}
        className="lead-frame flex snap-x snap-mandatory overflow-x-auto scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') goTo(index + 1)
          if (e.key === 'ArrowLeft') goTo(index - 1)
        }}
      >
        {slides.map((s, i) => {
          const img = (
            <Image
              src={s.src}
              alt={s.alt}
              fill
              sizes="(min-width: 1152px) 1152px, 100vw"
              priority={i === 0}
              className="object-cover"
            />
          )
          return (
            <div
              key={s.id}
              role="group"
              aria-roledescription="diapositiva"
              aria-label={`${i + 1} de ${slides.length}: ${s.title}`}
              className="relative aspect-video min-w-full snap-center bg-marian"
            >
              {s.link ? (
                <Link href={s.link} className="absolute inset-0 block" aria-label={s.title}>
                  {img}
                </Link>
              ) : (
                img
              )}
            </div>
          )
        })}
      </div>

      {many && (
        <div className="mt-5 flex items-center justify-between gap-3 text-ivory">
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => goTo(index - 1)} aria-label="Anuncio anterior" className="grid h-11 w-11 place-items-center rounded-full border-2 border-gold bg-ink text-xl hover:bg-gold hover:text-ink">
              <span aria-hidden="true">‹</span>
            </button>
            <button type="button" onClick={() => goTo(index + 1)} aria-label="Anuncio siguiente" className="grid h-11 w-11 place-items-center rounded-full border-2 border-gold bg-ink text-xl hover:bg-gold hover:text-ink">
              <span aria-hidden="true">›</span>
            </button>
            {!reduced && (
              <button type="button" onClick={() => setPlaying((p) => !p)} aria-label={playing ? 'Pausar el cambio automático' : 'Reanudar el cambio automático'} className="ml-1 rounded-full border-2 border-gold px-4 py-2 text-sm font-semibold hover:bg-gold hover:text-ink">
                {playing ? 'Pausar' : 'Reanudar'}
              </button>
            )}
          </div>
          <div className="flex items-center gap-2" role="group" aria-label="Elegir anuncio">
            {slides.map((s, i) => (
              <button
                key={s.id}
                type="button"
                onClick={() => goTo(i)}
                aria-label={`Ir al anuncio ${i + 1}`}
                aria-current={i === index}
                className={`h-3.5 rotate-45 border-2 border-gold transition-all ${i === index ? 'w-3.5 bg-gold-bright' : 'w-3.5 bg-transparent hover:bg-gold/50'}`}
              />
            ))}
          </div>
        </div>
      )}
    </section>
  )
}
