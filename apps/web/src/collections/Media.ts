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
      admin: { description: 'Describe la imagen para personas que no la ven (accesibilidad).' },
    },
    {
      name: 'credit',
      label: 'Autor o fuente',
      type: 'text',
      required: true,
      admin: { description: 'Quién creó la imagen o de dónde se obtuvo. Sin fuente verificada no se publica.' },
    },
    {
      name: 'license',
      label: 'Licencia',
      type: 'text',
      required: true,
      admin: { description: 'Por ejemplo: dominio público, CC BY 4.0, o permiso del autor.' },
    },
    {
      name: 'sourceUrl',
      label: 'Enlace a la fuente (opcional)',
      type: 'text',
    },
  ],
  upload: true,
}
