import type { CollectionConfig } from 'payload'

/**
 * Benutzer mit Rolle und optionalem Mandantenbezug.
 *
 *  entwickler  — sieht und bearbeitet alle Versorgungswerke
 *  redakteur   — sieht und bearbeitet ausschließlich sein eigenes Werk
 *
 * Das ist die minimale Rollenform, die FR-102/FR-103 für diesen Prototyp
 * braucht. Die vollständige Auth-/Rollen-Ausarbeitung ist T-010.
 */
export const Users: CollectionConfig = {
  slug: 'users',
  auth: true,
  admin: { useAsTitle: 'email', defaultColumns: ['email', 'role', 'tenant'] },
  access: {
    read: ({ req }) => Boolean(req.user),
    create: () => true,
    update: ({ req }) => Boolean(req.user),
    delete: ({ req }) => Boolean(req.user),
  },
  fields: [
    {
      name: 'role',
      type: 'select',
      label: 'Rolle',
      required: true,
      defaultValue: 'redakteur',
      options: [
        { label: 'Entwickler (alle Werke)', value: 'entwickler' },
        { label: 'Redakteur (eigenes Werk)', value: 'redakteur' },
      ],
    },
    {
      name: 'tenant',
      type: 'relationship',
      relationTo: 'tenants',
      label: 'Versorgungswerk',
      index: true,
      admin: {
        description: 'Pflicht für Redakteure — legt fest, welche Seiten bearbeitbar sind.',
        condition: (data) => data?.role === 'redakteur',
      },
    },
  ],
}
