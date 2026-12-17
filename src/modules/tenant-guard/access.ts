import type { Access, FieldAccess } from 'payload'
import {
  isPlatformUser,
  tenantContextFromRequest,
} from './context'

/**
 * Read access for tenant-owned collections.
 * No session → deny. Foreign tenant → an empty result set (where clause), never 403.
 */
export const tenantScopedRead: Access = ({ req }) => {
  const context = tenantContextFromRequest(req)
  if (!context) return false
  return { tenant: { equals: context.tenantId } }
}

/** Create access: a tenant-bound session is mandatory. Hooks force the tenant id. */
export const tenantScopedCreate: Access = ({ req }) => {
  return tenantContextFromRequest(req) !== null
}

/** Update/delete access: constrain to the caller's tenant at the query level. */
export const tenantScopedMutation: Access = ({ req }) => {
  const context = tenantContextFromRequest(req)
  if (!context) return false
  return { tenant: { equals: context.tenantId } }
}

/** The tenants collection: platform users read all, editors only their own tenant. */
export const ownTenantRead: Access = ({ req }) => {
  if (isPlatformUser(req)) return true
  const context = tenantContextFromRequest(req)
  if (!context) return false
  return { id: { equals: context.tenantId } }
}

/** Platform-wide role gate (Entwickler). Used for platform administration only. */
export const platformOnly: Access = ({ req }) => isPlatformUser(req)

/** Payload admin panel gate. Editors use the product UI, not this panel. */
export const platformAdminOnly: Access = ({ req }) => isPlatformUser(req)

/** Default deny. Used wherever no product decision exists yet. */
export const denyAll: Access = () => false

/** Field-level guard for tenant id: only a platform request may set it explicitly. */
export const tenantFieldWrite: FieldAccess = ({ req }) => isPlatformUser(req)
