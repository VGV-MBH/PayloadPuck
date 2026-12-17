import type { Access, CollectionConfig, Validate } from 'payload'
import { isPlatformUser, platformOnly } from '../modules/tenant-guard'

const ownUserOrPlatform: Access = ({ req }) => {
  if (!req.user) return false
  if (isPlatformUser(req)) return true
  return { id: { equals: req.user.id } }
}

const validateTenantAssignment: Validate = (value, { siblingData }) => {
  if (siblingData?.role === 'redakteur' && !value) {
    return 'Ein Redakteur benötigt einen Tenant.'
  }
  return true
}

/**
 * Users are the Payload auth collection. A Redakteur is bound to exactly one
 * tenant; an Entwickler is platform-scoped and may have no tenant.
 * Login hardening (password policy, MFA, rate limit) is owned by T-010/T-011.
 */
export const Users: CollectionConfig = {
  slug: 'users',
  auth: true,
  admin: {
    useAsTitle: 'email',
    defaultColumns: ['email', 'role', 'tenant'],
  },
  access: {
    admin: ({ req }) => isPlatformUser(req),
    read: ownUserOrPlatform,
    create: platformOnly,
    update: platformOnly,
    delete: platformOnly,
  },
  fields: [
    {
      name: 'role',
      type: 'select',
      required: true,
      defaultValue: 'redakteur',
      options: [
        { label: 'Redakteur', value: 'redakteur' },
        { label: 'Entwickler', value: 'entwickler' },
      ],
    },
    {
      name: 'tenant',
      type: 'relationship',
      relationTo: 'tenants',
      index: true,
      admin: {
        description: 'Pflicht für Redakteure. Entwickler sind plattformweit.',
      },
      validate: validateTenantAssignment,
    },
  ],
}
