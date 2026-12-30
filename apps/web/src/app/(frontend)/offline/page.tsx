import Link from 'next/link'
import { pageMeta } from '@/lib/site'

export const metadata = pageMeta('Sin conexión', 'No hay internet en este momento. Las oraciones y las páginas que ya visitaste siguen disponibles.', '/offline', { noindex: true })

export default function OfflinePage() {
  return (
    <main id="contenido" tabIndex={-1} className="paper-grain flex min-h-screen items-center bg-ivory py-16">
      <div className="mx-auto max-w-xl px-4">
        <h1 className="font-display text-5xl font-bold">Sin conexión</h1>
        <p className="mt-4 text-lg">No hay internet en este momento. Las oraciones y las páginas que ya visitaste siguen disponibles.</p>
        <p className="mt-6">
          <Link href="/oraciones" className="rounded border-2 border-ink bg-ink px-5 py-3 font-semibold text-ivory">Ir a las oraciones</Link>
        </p>
      </div>
    </main>
  )
}
