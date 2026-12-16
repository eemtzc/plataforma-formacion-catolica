import { slugField } from 'payload'
import { totpAccess } from 'payload-totp'
import type { CollectionConfig } from 'payload'
import { slugifyEs } from './Articles'

export const Prayers: CollectionConfig = {
  slug: 'prayers',
  labels: { singular: 'Oración', plural: 'Oraciones' },
  admin: { useAsTitle: 'title', defaultColumns: ['title', 'published', 'source'] },
  access: {
    // El público solo ve las publicadas; el personal ve todas.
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
    { name: 'title', label: 'Título', type: 'text', required: true, admin: { description: 'Por ejemplo: Padre Nuestro, Ave María.' } },
    slugField({
      slugify: ({ valueToSlugify }) => slugifyEs(valueToSlugify),
      overrides: (row) => {
        const [auto, slug] = row.fields as any[]
        auto.label = 'Generar automáticamente desde el título'
        auto.admin = { ...auto.admin, description: 'Si está activo, la dirección se genera sola al guardar. Desactívalo para escribirla a mano.' }
        slug.label = 'Dirección (slug)'
        slug.admin = { ...slug.admin, description: 'Parte del enlace de la oración, por ejemplo: padre-nuestro. Si la cambias después de publicar, el enlace anterior deja de funcionar.' }
        return row
      },
    }),
    {
      name: 'image',
      label: 'Foto del encabezado',
      type: 'upload',
      relationTo: 'media',
      admin: { description: 'Elige una imagen de la sección Imágenes y archivos, o sube una nueva. Se muestra en el encabezado de la oración. Mejor horizontal (16:9).' },
    },
    { name: 'body', label: 'Texto de la oración (Markdown)', type: 'code', required: true, admin: { language: 'markdown', description: 'Una línea en blanco separa los párrafos. Para saltos de línea dentro de un párrafo, termina la línea con dos espacios.' } },
    {
      name: 'source',
      label: 'Fuente del texto',
      type: 'text',
      required: true,
      admin: { description: 'De dónde se tomó esta versión del texto (libro, sitio o edición). Obligatorio: así se sabe que la versión es la aprobada.' },
    },
    {
      name: 'sourceUrl',
      label: 'Enlace a la fuente (opcional)',
      type: 'text',
      validate: (v: string | null | undefined) =>
        !v || /^https?:\/\/\S+$/.test(v) ? true : 'Escribe un enlace completo que empiece con http:// o https://',
    },
    { name: 'published', label: 'Publicada', type: 'checkbox', defaultValue: false, index: true, admin: { position: 'sidebar', description: 'Solo las oraciones publicadas las ve el público.' } },
  ],
}
