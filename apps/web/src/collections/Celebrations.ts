import { totpAccess } from 'payload-totp'
import type { CollectionConfig } from 'payload'

export const CELEBRATION_RANKS = ['SOLEMNITY', 'FEAST', 'MEMORIAL', 'OPTIONAL_MEMORIAL', 'OTHER'] as const
export const CELEBRATION_RANK_LABELS: Record<(typeof CELEBRATION_RANKS)[number], string> = {
  SOLEMNITY: 'Solemnidad',
  FEAST: 'Fiesta',
  MEMORIAL: 'Memoria',
  OPTIONAL_MEMORIAL: 'Memoria opcional',
  OTHER: 'Otra celebración',
}

export const Celebrations: CollectionConfig = {
  slug: 'celebrations',
  labels: { singular: 'Celebración del día', plural: 'Celebraciones del día' },
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'month', 'day', 'rank', 'precept', 'published'],
    description: 'Santos, fiestas y solemnidades que aparecen en la sección del día de la portada. Las fechas movibles (por ejemplo Corpus Christi) se capturan con el año.',
  },
  access: {
    read: (args) => {
      if (args.req.user) return totpAccess(() => true)(args)
      return { published: { equals: true } }
    },
    create: ({ req }) => Boolean(req.user),
    update: ({ req }) => Boolean(req.user),
    delete: ({ req }) => req.user?.role === 'admin',
  },
  custom: { totp: { disableAccessWrapper: { read: true } } },
  fields: [
    { name: 'title', label: 'Celebración', type: 'text', required: true, admin: { description: 'Por ejemplo: Santo Tomás Becket, obispo y mártir.' } },
    { name: 'rank', label: 'Categoría', type: 'select', required: true, defaultValue: 'MEMORIAL', options: CELEBRATION_RANKS.map((r) => ({ label: CELEBRATION_RANK_LABELS[r], value: r })) },
    {
      type: 'row',
      fields: [
        { name: 'month', label: 'Mes (1 a 12)', type: 'number', required: true, min: 1, max: 12, index: true },
        { name: 'day', label: 'Día del mes', type: 'number', required: true, min: 1, max: 31, index: true },
        { name: 'year', label: 'Año (opcional)', type: 'number', min: 2020, max: 2100, admin: { description: 'Vacío = se repite cada año. Escríbelo solo para fechas que cambian, como Corpus Christi.' } },
      ],
    },
    { name: 'precept', label: 'Misa de precepto', type: 'checkbox', defaultValue: false, admin: { description: 'Márcala solo si ese día es de precepto en la Diócesis de El Paso. Los domingos se marcan solos.' } },
    { name: 'description', label: 'De qué trata (breve)', type: 'textarea', admin: { description: 'Dos o tres frases claras. Escríbelas desde una fuente que puedas citar.' } },
    { name: 'source', label: 'Fuente', type: 'text', required: true, admin: { description: 'De dónde sale la información (calendario de la USCCB, libro, sitio). Obligatoria.' } },
    { name: 'published', label: 'Publicada', type: 'checkbox', defaultValue: false, index: true, admin: { position: 'sidebar' } },
  ],
}
