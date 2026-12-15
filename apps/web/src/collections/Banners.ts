import { totpAccess } from 'payload-totp'
import type { CollectionConfig, Where } from 'payload'

/** Máximo de anuncios que muestra el carrusel a la vez. */
export const MAX_ACTIVE_BANNERS = 5

/**
 * Condición "activo hoy": publicado y con `today` (AAAA-MM-DD, hora de El Paso) entre inicio y fin, ambos inclusive.
 * Las fechas de Payload en modo "solo día" se guardan a las 12:00 UTC de ese día, por eso se compara por día completo.
 */
export function activeBannerWhere(today: string): Where {
  return {
    and: [
      { published: { equals: true } },
      { startDate: { less_than_equal: `${today}T23:59:59.999Z` } },
      { endDate: { greater_than_equal: `${today}T00:00:00.000Z` } },
    ],
  }
}

export const Banners: CollectionConfig = {
  slug: 'banners',
  labels: { singular: 'Anuncio', plural: 'Anuncios' },
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'startDate', 'endDate', 'published', 'order'],
    description: `Aparecen en el carrusel de la portada entre su fecha de inicio y de retiro. Se muestran como máximo ${MAX_ACTIVE_BANNERS} a la vez.`,
  },
  access: {
    // El público solo ve los anuncios activos hoy; el equipo ve todos (con 2FA).
    read: (args) => {
      if (args.req.user) return totpAccess(() => true)(args)
      return activeBannerWhere(new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Denver' }).format(new Date()))
    },
    create: ({ req }) => Boolean(req.user),
    update: ({ req }) => Boolean(req.user),
    delete: ({ req }) => req.user?.role === 'admin',
  },
  custom: { totp: { disableAccessWrapper: { read: true } } },
  fields: [
    { name: 'title', label: 'Título (solo para el panel)', type: 'text', required: true },
    {
      name: 'image',
      label: 'Imagen del anuncio',
      type: 'upload',
      relationTo: 'media',
      required: true,
      admin: {
        description:
          'Formato 16:9, 1600 x 900 píxeles. Pon el texto importante al centro para que se vea completo también en celular. La imagen debe tener autor y licencia en Imágenes y archivos.',
      },
    },
    {
      name: 'link',
      label: 'Enlace al hacer clic (opcional)',
      type: 'text',
      validate: (v: string | null | undefined) =>
        !v || /^(https?:\/\/\S+|\/\S*)$/.test(v) ? true : 'Escribe un enlace completo (http:// o https://) o una ruta del sitio que empiece con /',
    },
    {
      type: 'row',
      fields: [
        { name: 'startDate', label: 'Se muestra desde', type: 'date', required: true, admin: { date: { pickerAppearance: 'dayOnly', displayFormat: 'dd/MM/yyyy' } } },
        {
          name: 'endDate',
          label: 'Se retira después de',
          type: 'date',
          required: true,
          admin: { date: { pickerAppearance: 'dayOnly', displayFormat: 'dd/MM/yyyy' } },
          validate: (value: Date | string | null | undefined, { siblingData }: { siblingData: Record<string, unknown> }) => {
            const start = siblingData?.startDate
            if (value && start && new Date(value as string) < new Date(start as string)) {
              return 'La fecha de retiro no puede ser anterior a la de inicio.'
            }
            return true
          },
        },
      ],
    },
    {
      name: 'order',
      label: 'Orden',
      type: 'number',
      defaultValue: 10,
      admin: { description: 'El número menor aparece primero.' },
    },
    { name: 'published', label: 'Publicado', type: 'checkbox', defaultValue: true },
  ],
}
