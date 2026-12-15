import { slugField } from 'payload'
import { totpAccess } from 'payload-totp'
import type { CollectionConfig } from 'payload'
import { slugifyEs } from './Articles'

export const CHURCH_TYPES = ['CATHEDRAL', 'PARISH', 'MISSION', 'CHURCH'] as const
export const CHURCH_TYPE_LABELS: Record<(typeof CHURCH_TYPES)[number], string> = {
  CATHEDRAL: 'Catedral',
  PARISH: 'Parroquia',
  MISSION: 'Misión',
  CHURCH: 'Iglesia',
}

export const ZONES = ['EL_PASO', 'WEST_TEXAS'] as const
export const ZONE_LABELS: Record<(typeof ZONES)[number], string> = {
  EL_PASO: 'El Paso y condado',
  WEST_TEXAS: 'Oeste de Texas',
}

export const Churches: CollectionConfig = {
  slug: 'churches',
  labels: { singular: 'Iglesia', plural: 'Iglesias' },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'type', 'city', 'zone', 'published', 'lastVerifiedAt'],
    description: 'Parroquias, misiones, catedral e iglesias de la Diócesis de El Paso. Los horarios se revisan con cada iglesia.',
    listSearchableFields: ['name', 'city', 'address'],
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
    { name: 'name', label: 'Nombre', type: 'text', required: true },
    slugField({
      useAsSlug: 'name',
      slugify: ({ valueToSlugify }) => slugifyEs(valueToSlugify),
      overrides: (row) => {
        const [auto, slug] = row.fields as any[]
        auto.label = 'Generar automáticamente desde el nombre'
        auto.admin = { ...auto.admin, description: 'Si está activo, la dirección web se genera sola al guardar.' }
        slug.label = 'Dirección web (slug)'
        slug.admin = { ...slug.admin, description: 'Parte del enlace de la iglesia. Si la cambias, el enlace anterior deja de funcionar.' }
        return row
      },
    }),
    {
      type: 'row',
      fields: [
        { name: 'type', label: 'Tipo', type: 'select', required: true, defaultValue: 'PARISH', options: CHURCH_TYPES.map((t) => ({ label: CHURCH_TYPE_LABELS[t], value: t })), index: true },
        { name: 'zone', label: 'Zona', type: 'select', options: ZONES.map((z) => ({ label: ZONE_LABELS[z], value: z })), index: true },
        { name: 'published', label: 'Publicada en el sitio', type: 'checkbox', defaultValue: true, index: true },
      ],
    },
    {
      type: 'collapsible',
      label: 'Ubicación y contacto',
      admin: { initCollapsed: false },
      fields: [
        { name: 'city', label: 'Ciudad', type: 'text' },
        { name: 'address', label: 'Dirección', type: 'text', admin: { description: 'Calle y número. Sin dirección no se muestra el botón "Cómo llegar".' } },
        {
          type: 'row',
          fields: [
            { name: 'postalCode', label: 'Código postal', type: 'text' },
            { name: 'poBox', label: 'Apartado postal', type: 'text' },
            { name: 'phone', label: 'Teléfono', type: 'text' },
          ],
        },
        {
          name: 'website',
          label: 'Sitio web (opcional)',
          type: 'text',
          validate: (v: string | null | undefined) => (!v || /^https?:\/\/\S+$/.test(v) ? true : 'Escribe un enlace completo que empiece con http:// o https://'),
        },
      ],
    },
    {
      type: 'collapsible',
      label: 'Sacerdotes',
      admin: { initCollapsed: false },
      fields: [
        { name: 'pastor', label: 'Párroco o administrador (se muestra en el sitio)', type: 'text' },
        { name: 'vicars', label: 'Vicarios parroquiales (solo panel)', type: 'text', admin: { description: 'No se muestra al público.' } },
      ],
    },
    {
      name: 'scheduleText',
      label: 'Horarios (texto original)',
      type: 'textarea',
      admin: {
        description:
          'Texto tal como lo publicó la diócesis. Se muestra en la página de la iglesia mientras los horarios se estructuran. Separa los bloques con " | " o con saltos de línea.',
        rows: 8,
      },
    },
    {
      type: 'collapsible',
      label: 'Origen y verificación',
      admin: { initCollapsed: false },
      fields: [
        { name: 'source', label: 'Fuente de los datos', type: 'text', admin: { description: 'Por ejemplo: "Página de la diócesis, consultada el 12/12/2026".' } },
        {
          name: 'lastVerifiedAt',
          label: 'Última verificación con la iglesia',
          type: 'date',
          admin: { date: { pickerAppearance: 'dayOnly', displayFormat: 'dd/MM/yyyy' }, description: 'Déjala vacía si todavía no se ha confirmado con la parroquia.' },
        },
        { name: 'notes', label: 'Notas internas (solo panel)', type: 'textarea' },
      ],
    },
  ],
}
