'use client'
import { useEffect, useState } from 'react'

/** Alterna entre modo claro y oscuro. La elección se guarda en este navegador; sin elección, se respeta la del sistema. */
export function ThemeToggle({ className = '' }: { className?: string }) {
  const [dark, setDark] = useState(false)
  useEffect(() => setDark(document.documentElement.dataset.theme === 'dark'), [])

  function toggle() {
    const next = dark ? 'light' : 'dark'
    document.documentElement.dataset.theme = next
    try { localStorage.setItem('ho-theme', next) } catch {}
    setDark(!dark)
  }

  return (
    <button type="button" onClick={toggle} aria-pressed={dark} className={`rounded border border-gold px-3 py-1.5 text-sm font-semibold text-ivory hover:border-gold-bright hover:text-gold-bright ${className}`}>
      {dark ? 'Modo claro' : 'Modo oscuro'}
    </button>
  )
}
