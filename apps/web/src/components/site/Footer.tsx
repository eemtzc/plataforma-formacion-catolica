import { RosetteMark } from './Rosette'

export function SiteFooter() {
  return (
    <footer className="border-t-2 border-gold bg-ink text-ivory">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-3">
          <RosetteMark className="h-8 w-8" />
          <span className="font-display text-xl font-bold">Hagamos Oración</span>
        </div>
        <p className="max-w-xl text-sm text-ivory/80">
          Sitio de formación e información. No es un documento oficial de la Iglesia ni sustituye la guía de un sacerdote. Los horarios los confirma cada parroquia.
        </p>
      </div>
    </footer>
  )
}
