import type { CollectionConfig } from 'payload'
import { denyAll, ownTenantRead } from '../modules/tenant-guard'

/**
 * Tenant = one fund organization = one public website.
 * Provisioning is owned by T-012; until then writes are denied by default.
 */
export const Tenants: CollectionConfig = {
  slug: 'tenants',
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'domain', 'status'],
  },
  access: {
    read: ownTenantRead,
    create: denyAll,
    update: denyAll,
    delete: denyAll,
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
    },
    {
      name: 'legalEntity',
      type: 'text',
      required: true,
    },
    {
      name: 'domain',
      type: 'text',
      required: true,
      unique: true,
      index: true,
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'active',
      index: true,
      options: [
        { label: 'Aktiv', value: 'active' },
        { label: 'Gesperrt', value: 'suspended' },
      ],
    },
    {
      name: 'settings',
      type: 'json',
      admin: {
        description: 'Tenant-Flags, z. B. { "locale": "de", "mfa_for_editors": false }',
      },
    },
  ],
}
