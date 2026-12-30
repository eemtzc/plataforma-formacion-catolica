import { slugField } from 'payload'
import { totpAccess } from 'payload-totp'
import type { CollectionConfig } from 'payload'
import { slugifyEs } from './Articles'

export const Glossary: CollectionConfig = {
  slug: 'glossary',
  labels: { singular: 'Término del glosario', plural: 'Glosario' },
  admin: { useAsTitle: 'term', defaultColumns: ['term', 'published', 'source'] },
  access: {
    // El público solo ve los publicados; el personal ve todos.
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
    { name: 'term', label: 'Término', type: 'text', required: true, admin: { description: 'Por ejemplo: Solemnidad, Misa de precepto, Adoración Eucarística.' } },
    slugField({
      useAsSlug: 'term',
      slugify: ({ valueToSlugify }) => slugifyEs(valueToSlugify),
      overrides: (row) => {
        const [auto, slug] = row.fields as any[]
        auto.label = 'Generar automáticamente desde el término'
        auto.admin = { ...auto.admin, description: 'Si está activo, la dirección se genera sola al guardar. Desactívalo para escribirla a mano.' }
        slug.label = 'Dirección (slug)'
        slug.admin = { ...slug.admin, description: 'Es el ancla del enlace, por ejemplo: /glosario#solemnidad. Si la cambias después de publicar, el enlace anterior deja de funcionar.' }
        return row
      },
    }),
    { name: 'definition', label: 'Definición', type: 'textarea', required: true, admin: { description: 'Redactada en lenguaje sencillo, sin jerga. Una línea en blanco separa párrafos.' } },
    {
      name: 'source',
      label: 'Fuente de la definición',
      type: 'text',
      required: true,
      admin: { description: 'De dónde se tomó o se verificó (Catecismo, Ordenación General del Misal Romano, diccionario, sacerdote asesor). Obligatorio: nada se publica sin fuente.' },
    },
    {
      name: 'sourceUrl',
      label: 'Enlace a la fuente (opcional)',
      type: 'text',
      validate: (v: string | null | undefined) =>
        !v || /^https?:\/\/\S+$/.test(v) ? true : 'Escribe un enlace completo que empiece con http:// o https://',
    },
    { name: 'published', label: 'Publicado', type: 'checkbox', defaultValue: false, index: true, admin: { position: 'sidebar', description: 'Solo los términos publicados los ve el público.' } },
  ],
}
