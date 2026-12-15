import { totpAccess } from 'payload-totp'
import { BIBLE_BOOKS } from '../lib/bibleBooks'
import type { CollectionConfig } from 'payload'
import { APIError, slugField } from 'payload'

export const STATUSES = [
  'DRAFT',
  'IN_REVIEW',
  'APPROVED',
  'PUBLISHED',
  'NEEDS_CORRECTION',
  'ARCHIVED',
] as const

export const DOCTRINAL = [
  'DOGMA',
  'DOCTRINE',
  'ECCLESIASTICAL_DISCIPLINE',
  'MORAL_TEACHING',
  'APOSTOLIC_TRADITION',
  'DEVOTIONAL_TRADITION',
  'THEOLOGICAL_OPINION',
  'PUBLIC_REVELATION',
  'PRIVATE_REVELATION',
  'HISTORICAL_FACT',
  'THEOLOGICAL_INTERPRETATION',
] as const

// "¿Qué es un dogma?" -> "que-es-un-dogma" (accents and ñ become plain letters)
export function slugifyEs(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined
  const slug = value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return slug || undefined
}

type Role = 'admin' | 'editor' | 'author' | 'reviewer'

// Who may move an article INTO a given status.
const CAN_SET: Record<(typeof STATUSES)[number], Role[]> = {
  DRAFT: ['admin', 'editor', 'author', 'reviewer'],
  IN_REVIEW: ['admin', 'editor', 'author'],
  APPROVED: ['admin', 'reviewer'],
  NEEDS_CORRECTION: ['admin', 'reviewer'],
  PUBLISHED: ['admin'],
  ARCHIVED: ['admin', 'editor'],
}

export const STATUS_LABELS: Record<(typeof STATUSES)[number], string> = {
  DRAFT: 'Borrador',
  IN_REVIEW: 'En revisión',
  APPROVED: 'Aprobado',
  PUBLISHED: 'Publicado',
  NEEDS_CORRECTION: 'Requiere corrección',
  ARCHIVED: 'Archivado',
}

// Plain literal Spanish labels; the reviewer should confirm the wording.
export const DOCTRINAL_LABELS: Record<(typeof DOCTRINAL)[number], string> = {
  DOGMA: 'Dogma',
  DOCTRINE: 'Doctrina',
  ECCLESIASTICAL_DISCIPLINE: 'Disciplina eclesiástica',
  MORAL_TEACHING: 'Enseñanza moral',
  APOSTOLIC_TRADITION: 'Tradición apostólica',
  DEVOTIONAL_TRADITION: 'Tradición devocional',
  THEOLOGICAL_OPINION: 'Opinión teológica',
  PUBLIC_REVELATION: 'Revelación pública',
  PRIVATE_REVELATION: 'Revelación privada',
  HISTORICAL_FACT: 'Hecho histórico',
  THEOLOGICAL_INTERPRETATION: 'Interpretación teológica',
}

export const FORMATION_LABELS = { INTRO: 'Introductorio', INTERMEDIATE: 'Intermedio', ADVANCED: 'Avanzado' } as const

export const Articles: CollectionConfig = {
  slug: 'articles',
  labels: { singular: 'Artículo', plural: 'Artículos' },
  admin: { useAsTitle: 'title' },
  versions: { maxPerDoc: 0 }, // keep every version (restore must never lose history)
  access: {
    // Public reads only PUBLISHED; staff read everything.
    read: (args) =>
      args.req.user ? totpAccess(() => true)(args) : { status: { equals: 'PUBLISHED' } },
    create: ({ req }) => Boolean(req.user),
    update: ({ req }) => Boolean(req.user),
    delete: ({ req }) => req.user?.role === 'admin',
  },
  // Public reads must bypass the TOTP wrapper; the staff branch above still goes through totpAccess.
  custom: { totp: { disableAccessWrapper: { read: true } } },
  hooks: {
    beforeChange: [
      ({ data, originalDoc, req, operation }) => {
        const to = data.status as (typeof STATUSES)[number] | undefined
        const from = originalDoc?.status
        const role = req.user?.role as Role | undefined

        // New articles always start as DRAFT.
        if (operation === 'create') {
          data.status = 'DRAFT'
          return data
        }
        if (to && to !== from) {
          if (!role || !CAN_SET[to].includes(role)) {
            throw new APIError(`Role "${role}" cannot move an article to ${to}`, 403)
          }
        }
        const finalStatus = to ?? from
        const aiAssisted = data.aiAssisted ?? originalDoc?.aiAssisted
        const reviewer = data.reviewer ?? originalDoc?.reviewer
        if (finalStatus === 'PUBLISHED' && aiAssisted && !reviewer) {
          throw new APIError('AI-assisted content needs a human reviewer before publishing', 400)
        }
        if (finalStatus === 'PUBLISHED' && from !== 'APPROVED' && from !== 'PUBLISHED') {
          throw new APIError('Only APPROVED articles can be PUBLISHED', 400)
        }
        return data
      },
    ],
  },
  fields: [
    { name: 'title', label: 'Título', type: 'text', required: true, localized: true },
    slugField({
      localized: true,
      slugify: ({ valueToSlugify }) => slugifyEs(valueToSlugify),
      overrides: (row) => {
        // fields[0] = checkbox "generate automatically", fields[1] = the slug text input
        const [auto, slug] = row.fields as any[]
        auto.label = 'Generar automáticamente desde el título'
        auto.admin = { ...auto.admin, description: 'Si está activo, la dirección se genera sola al guardar. Desactívalo para escribirla a mano.' }
        slug.label = 'Dirección (slug)'
        slug.admin = { ...slug.admin, description: 'Parte del enlace del artículo, por ejemplo: que-es-un-dogma. Si la cambias después de publicar, el enlace anterior deja de funcionar.' }
        return row
      },
    }),
    { name: 'summary', label: 'Resumen', type: 'textarea', localized: true },
    {
      name: 'image',
      label: 'Imagen del artículo',
      type: 'upload',
      relationTo: 'media',
      admin: { description: 'Elige una imagen de la sección Imágenes y archivos, o sube una nueva.' },
    },
    { name: 'body', label: 'Contenido (Markdown)', type: 'code', admin: { language: 'markdown' }, localized: true },
    {
      name: 'status',
      label: 'Estado',
      type: 'select',
      required: true,
      defaultValue: 'DRAFT',
      options: STATUSES.map((s) => ({ label: STATUS_LABELS[s], value: s })),
      index: true,
    },
    {
      name: 'doctrinalClassification',
      label: 'Clasificación doctrinal',
      type: 'select',
      required: true,
      options: DOCTRINAL.map((s) => ({ label: DOCTRINAL_LABELS[s], value: s })),
    },
    {
      name: 'formationLevel',
      label: 'Nivel de formación',
      type: 'select',
      options: [
        { label: 'Introductorio', value: 'INTRO' },
        { label: 'Intermedio', value: 'INTERMEDIATE' },
        { label: 'Avanzado', value: 'ADVANCED' },
      ],
    },
    {
      name: 'scriptureRefs',
      label: 'Referencias bíblicas',
      labels: { singular: 'Referencia', plural: 'Referencias' },
      type: 'array',
      fields: [
        {
          name: 'book',
          label: 'Libro',
          type: 'select',
          required: true,
          options: BIBLE_BOOKS.map((b) => ({ label: b.name, value: b.code })),
        },
        { name: 'chapter', label: 'Capítulo', type: 'number', required: true },
        { name: 'verses', label: 'Versículos', type: 'text' },
      ],
    },
    {
      name: 'catechismRefs',
      label: 'Referencias al Catecismo (CIC)',
      labels: { singular: 'Referencia', plural: 'Referencias' },
      type: 'array',
      fields: [
        { name: 'from', label: 'Del número', type: 'number', required: true },
        { name: 'to', label: 'Al número (opcional)', type: 'number' },
        {
          name: 'officialUrl',
          label: 'Enlace al texto oficial (opcional)',
          type: 'text',
          validate: (v: string | null | undefined) =>
            !v || /^https?:\/\/\S+$/.test(v) ? true : 'Escribe un enlace completo que empiece con http:// o https://',
          admin: { description: 'Dirección del texto oficial del Catecismo para este número. Pégala completa.' },
        },
      ],
    },
    { name: 'aiAssisted', label: 'Redactado con ayuda de IA', type: 'checkbox', defaultValue: true },
    { name: 'author', label: 'Autor', type: 'relationship', relationTo: 'users' },
    { name: 'reviewer', label: 'Revisor doctrinal', type: 'relationship', relationTo: 'users' },
  ],
}

