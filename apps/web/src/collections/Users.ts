import type { CollectionConfig } from 'payload'

export const ROLES = ['admin', 'editor', 'author', 'reviewer'] as const
export type Role = (typeof ROLES)[number]

const ROLE_LABELS: Record<Role, string> = {
  admin: 'Administrador',
  editor: 'Editor',
  author: 'Autor',
  reviewer: 'Revisor doctrinal',
}

export const Users: CollectionConfig = {
  slug: 'users',
  labels: { singular: 'Usuario', plural: 'Usuarios' },
  admin: {
    useAsTitle: 'email',
  },
  auth: true,
  fields: [
    {
      name: 'role',
      label: 'Rol',
      type: 'select',
      required: true,
      defaultValue: 'author',
      options: ROLES.map((r) => ({ label: ROLE_LABELS[r], value: r })),
      saveToJWT: true,
    },
  ],
}
