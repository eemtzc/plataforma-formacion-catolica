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

export const SCHEDULE_KINDS = ['MASS', 'CONFESSION', 'ADORATION', 'HOLY_HOUR', 'OTHER'] as const
export const SCHEDULE_KIND_LABELS: Record<(typeof SCHEDULE_KINDS)[number], string> = {
  MASS: 'Misa',
  CONFESSION: 'Confesión',
  ADORATION: 'Adoración eucarística',
  HOLY_HOUR: 'Hora santa',
  OTHER: 'Otro (liturgia, rosario, devociones, avisos)',
}

export const DAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'] as const
export const DAY_LABELS: Record<(typeof DAYS)[number], string> = {
  SUN: 'Domingo',
  MON: 'Lunes',
  TUE: 'Martes',
  WED: 'Miércoles',
  THU: 'Jueves',
  FRI: 'Viernes',
  SAT: 'Sábado',
}

export const FREQUENCIES = ['ALL', 'FIRST', 'SECOND', 'THIRD', 'FOURTH', 'LAST'] as const
export const FREQUENCY_LABELS: Record<(typeof FREQUENCIES)[number], string> = {
  ALL: 'Todas las semanas',
  FIRST: '1.er del mes',
  SECOND: '2.º del mes',
  THIRD: '3.er del mes',
  FOURTH: '4.º del mes',
  LAST: 'Último del mes',
}

export const LANGUAGES = ['ES', 'EN', 'BI', 'LA', 'OTHER'] as const
export const LANGUAGE_LABELS: Record<(typeof LANGUAGES)[number], string> = {
  ES: 'Español',
  EN: 'Inglés',
  BI: 'Bilingüe',
  LA: 'Latín',
  OTHER: 'Otro idioma',
}

const timeField = (name: string, label: string, required = false) => ({
  name,
  label,
  type: 'text' as const,
  required,
  validate: (v: string | null | undefined) => (!v || /^([01]\d|2[0-3]):[0-5]\d$/.test(v) ? true : 'Escribe la hora en formato 24 horas, por ejemplo 08:30 o 17:00'),
  admin: { width: '25%', placeholder: '17:00' },
})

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
      name: 'schedules',
      label: 'Horarios estructurados',
      labels: { singular: 'Horario', plural: 'Horarios' },
      type: 'array',
      admin: {
        description:
          'Cada fila es un horario: tipo, días, hora y, en misas, el idioma. Es lo que usan los filtros del buscador. Una fila sin días ni hora sirve como aviso (por ejemplo "Días de precepto: según se anuncie").',
        initCollapsed: true,
      },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'kind', label: 'Tipo', type: 'select', required: true, defaultValue: 'MASS', options: SCHEDULE_KINDS.map((k) => ({ label: SCHEDULE_KIND_LABELS[k], value: k })) },
            { name: 'days', label: 'Días', type: 'select', hasMany: true, options: DAYS.map((d) => ({ label: DAY_LABELS[d], value: d })) },
            { name: 'frequency', label: 'Frecuencia', type: 'select', defaultValue: 'ALL', options: FREQUENCIES.map((f) => ({ label: FREQUENCY_LABELS[f], value: f })) },
          ],
        },
        {
          type: 'row',
          fields: [
            timeField('startTime', 'Hora de inicio (24 h)'),
            timeField('endTime', 'Hora de fin (opcional)'),
            { name: 'language', label: 'Idioma (misas)', type: 'select', options: LANGUAGES.map((l) => ({ label: LANGUAGE_LABELS[l], value: l })) },
          ],
        },
        {
          type: 'row',
          fields: [
            { name: 'precept', label: 'Misa de precepto', type: 'checkbox', defaultValue: false },
            { name: 'byAppointment', label: 'También por cita', type: 'checkbox', defaultValue: false },
          ],
        },
        { name: 'note', label: 'Nota (se muestra al público)', type: 'text' },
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
