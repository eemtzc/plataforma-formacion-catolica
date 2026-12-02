import { totpAccess } from 'payload-totp'
import type { CollectionConfig } from 'payload'
import { APIError } from 'payload'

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

export const Articles: CollectionConfig = {
  slug: 'articles',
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
    { name: 'title', type: 'text', required: true, localized: true },
    { name: 'slug', type: 'text', required: true, localized: true, index: true },
    { name: 'summary', type: 'textarea', localized: true },
    { name: 'body', type: 'code', admin: { language: 'markdown' }, localized: true },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'DRAFT',
      options: STATUSES.map((s) => ({ label: s, value: s })),
      index: true,
    },
    {
      name: 'doctrinalClassification',
      type: 'select',
      required: true,
      options: DOCTRINAL.map((s) => ({ label: s, value: s })),
    },
    {
      name: 'formationLevel',
      type: 'select',
      options: [
        { label: 'Introductorio', value: 'INTRO' },
        { label: 'Intermedio', value: 'INTERMEDIATE' },
        { label: 'Avanzado', value: 'ADVANCED' },
      ],
    },
    {
      name: 'scriptureRefs',
      type: 'array',
      fields: [
        { name: 'book', type: 'text', required: true },
        { name: 'chapter', type: 'number', required: true },
        { name: 'verses', type: 'text' },
      ],
    },
    {
      name: 'catechismRefs',
      type: 'array',
      fields: [
        { name: 'from', type: 'number', required: true },
        { name: 'to', type: 'number' },
      ],
    },
    { name: 'aiAssisted', type: 'checkbox', defaultValue: true },
    { name: 'author', type: 'relationship', relationTo: 'users' },
    { name: 'reviewer', type: 'relationship', relationTo: 'users' },
  ],
}

