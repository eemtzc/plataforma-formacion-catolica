import type { Metadata } from 'next'
import { Cormorant_Garamond, Source_Sans_3 } from 'next/font/google'
import React from 'react'
import './globals.css'

const display = Cormorant_Garamond({ subsets: ['latin'], weight: ['500', '600', '700'], variable: '--font-cormorant', display: 'swap' })
const body = Source_Sans_3({ subsets: ['latin'], weight: ['400', '600'], variable: '--font-source', display: 'swap' })

export const metadata: Metadata = {
  title: 'Hagamos Oración',
  description: 'Formación católica, año litúrgico y horarios de misas, confesiones y adoración en la Diócesis de El Paso.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`${display.variable} ${body.variable}`}>
      <body suppressHydrationWarning>{children}</body>
    </html>
  )
}
