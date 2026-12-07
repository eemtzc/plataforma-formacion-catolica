import type { CollectionConfig } from 'payload'

export const Media: CollectionConfig = {
  slug: 'media',
  labels: { singular: 'Imagen o archivo', plural: 'Imágenes y archivos' },
  access: {
    read: () => true,
  },
  custom: { totp: { disableAccessWrapper: { read: true } } },
  fields: [
    {
      name: 'alt',
      label: 'Texto alternativo',
      type: 'text',
      required: true,
    },
  ],
  upload: true,
}
