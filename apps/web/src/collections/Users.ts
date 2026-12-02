import type { CollectionConfig } from 'payload'

export const ROLES = ['admin', 'editor', 'author', 'reviewer'] as const
export type Role = (typeof ROLES)[number]

export const Users: CollectionConfig = {
  slug: 'users',
  admin: {
    useAsTitle: 'email',
  },
  auth: true,
  fields: [
    {
      name: 'role',
      type: 'select',
      required: true,
      defaultValue: 'author',
      options: ROLES.map((r) => ({ label: r, value: r })),
      saveToJWT: true,
    },
  ],
}
