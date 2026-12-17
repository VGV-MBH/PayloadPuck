import type { CollectionConfig } from 'payload'
import {
  enforceTenantOnWrite,
  tenantScopedCreate,
  tenantScopedMutation,
  tenantScopedRead,
} from '../modules/tenant-guard'

/**
 * Page within exactly one tenant. Every access path is tenant-filtered; the
 * write hook forces the tenant id from the session. Draft tree, publish and
 * trash semantics arrive in T-020…T-024 — here only the isolation contract.
 */
export const Pages: CollectionConfig = {
  slug: 'pages',
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'path', 'status', 'tenant'],
  },
  access: {
    create: tenantScopedCreate,
    read: tenantScopedRead,
    update: tenantScopedMutation,
    delete: tenantScopedMutation,
  },
  hooks: {
    beforeChange: [enforceTenantOnWrite()],
  },
  indexes: [
    {
      fields: ['tenant', 'path'],
      unique: true,
    },
  ],
  fields: [
    {
      name: 'tenant',
      type: 'relationship',
      relationTo: 'tenants',
      required: true,
      index: true,
    },
    {
      name: 'title',
      type: 'text',
      required: true,
    },
    {
      name: 'path',
      type: 'text',
      required: true,
      index: true,
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'draft_only',
      index: true,
      options: [
        { label: 'Nur Entwurf', value: 'draft_only' },
        { label: 'Veröffentlicht', value: 'published' },
        { label: 'Entwurf vorhanden', value: 'has_draft' },
      ],
    },
    {
      name: 'draft',
      type: 'json',
      admin: {
        description: 'Layout-Baum; maximale Tiefe 3 wird ab T-021 beim Schreiben geprüft.',
      },
    },
    {
      name: 'draftSavedAt',
      type: 'date',
      admin: { readOnly: true },
    },
    {
      name: 'deletedAt',
      type: 'date',
      admin: { readOnly: true },
    },
  ],
}
