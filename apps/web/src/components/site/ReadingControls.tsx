'use client'
import { useEffect, useState } from 'react'

/** Barra de herramientas del artículo: modo lectura (solo el texto, letra grande) e impresión. */
export function ReadingControls() {
  const [on, setOn] = useState(false)

  useEffect(() => {
    const root = document.documentElement
    if (on) root.dataset.reading = 'on'
    else delete root.dataset.reading
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOn(false) }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      delete root.dataset.reading
    }
  }, [on])

  const btn = 'rounded border-2 border-accent px-4 py-2 text-base font-semibold text-accent hover:bg-gold-bright hover:border-gold-bright hover:text-ink'
  return (
    <div className="no-print mb-6 flex flex-wrap gap-3" role="group" aria-label="Opciones de lectura">
      <button type="button" className={btn} aria-pressed={on} onClick={() => setOn((v) => !v)}>
        {on ? 'Salir del modo lectura' : 'Modo lectura'}
      </button>
      <button type="button" className={btn} onClick={() => window.print()}>
        Imprimir
      </button>
    </div>
  )
}
