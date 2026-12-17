import type { CollectionConfig } from 'payload'

/**
 * Auth collection. Login is enabled so the admin UI is reachable the same way
 * a real editor would use it — no `access: () => true` shortcut on auth.
 */
export const Users: CollectionConfig = {
  slug: 'users',
  auth: true,
  admin: {
    useAsTitle: 'email',
  },
  access: {
    read: () => true,
    create: () => true,
  },
  fields: [],
}
