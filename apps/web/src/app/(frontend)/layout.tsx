import type { Metadata, Viewport } from 'next'
import { Cormorant_Garamond, Source_Sans_3 } from 'next/font/google'
import React from 'react'
import { SITE_NAME, SITE_URL } from '@/lib/site'
import { RegisterSW } from '@/components/site/RegisterSW'
import './globals.css'

const display = Cormorant_Garamond({ subsets: ['latin'], weight: ['500', '600', '700'], variable: '--font-cormorant', display: 'swap' })
const body = Source_Sans_3({ subsets: ['latin'], weight: ['400', '600'], variable: '--font-source', display: 'swap' })

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: SITE_NAME,
  description: 'Formación católica, año litúrgico y horarios de misas, confesiones y adoración en la Diócesis de El Paso.',
  openGraph: { siteName: SITE_NAME, type: 'website', locale: 'es' },
  twitter: { card: 'summary' },
  icons: { icon: '/icons/icon-192.png', apple: '/icons/apple-touch-icon.png' },
  appleWebApp: { capable: true, title: 'Hagamos Oración', statusBarStyle: 'black-translucent' },
}

export const viewport: Viewport = { themeColor: '#0b1a2f' }

/** Antes de pintar: aplica la elección guardada (o la del sistema) para que no parpadee. */
const THEME_SCRIPT = "try{var t=localStorage.getItem('ho-theme');if(t!=='light'&&t!=='dark'){t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}document.documentElement.dataset.theme=t}catch(e){}"

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`${display.variable} ${body.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body suppressHydrationWarning>
        <a href="#contenido" className="skip-link">Saltar al contenido</a>
        {children}
        <RegisterSW />
      </body>
    </html>
  )
}
