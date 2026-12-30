import { RosetteMark } from './Rosette'

/** Pie fijo: siempre visible en la parte baja de la ventana. El espaciador evita que tape el final del contenido. */
export function SiteFooter() {
  return (
    <>
      <div data-chrome aria-hidden="true" className="h-24 sm:h-16" />
      <footer data-chrome className="fixed inset-x-0 bottom-0 z-30 border-t-2 border-gold bg-ink text-ivory">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2">
          <RosetteMark className="hidden h-7 w-7 shrink-0 sm:block" />
          <p className="text-xs leading-snug text-ivory/85 sm:text-sm">
            <strong className="font-display text-base text-ivory">Hagamos Oración</strong>
            <span className="mx-2 hidden text-gold sm:inline" aria-hidden="true">◆</span>
            <br className="sm:hidden" />
            Sitio de formación e información; no es un documento oficial de la Iglesia ni sustituye la guía de un sacerdote. Los horarios los confirma cada parroquia.
          </p>
        </div>
      </footer>
    </>
  )
}
