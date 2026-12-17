import type { CollectionBeforeChangeHook } from 'payload'
import { normalizeTenantId, tenantContextFromRequest } from './context'
import { TenantIdInvalidError, TenantScopeViolationError } from './errors'

interface TenantOwnedData {
  tenant?: unknown
}

/**
 * Enforces tenant ownership on every write of a tenant-owned collection.
 *
 * - Request with tenant context: the tenant is always taken from the session.
 *   A body value is ignored, an existing foreign document is rejected.
 * - System/provisioning write (seed, migration, explicit platform operation):
 *   an explicit tenant id is required on create; the tenant can never be
 *   reassigned on update.
 *
 * This hook runs in addition to the access functions. Access decides *whether*
 * a write happens; this hook decides *which tenant* it lands in.
 */
export function enforceTenantOnWrite(): CollectionBeforeChangeHook {
  return ({ data, operation, originalDoc, req }) => {
    const context = tenantContextFromRequest(req)
    const incoming = data as TenantOwnedData
    const existingTenantId = normalizeTenantId(
      (originalDoc as TenantOwnedData | undefined)?.tenant,
    )

    if (context) {
      if (operation === 'update' && existingTenantId && existingTenantId !== context.tenantId) {
        throw new TenantScopeViolationError()
      }
      return { ...data, tenant: context.tenantId }
    }

    if (operation === 'create') {
      const explicitTenantId = normalizeTenantId(incoming.tenant)
      if (!explicitTenantId) {
        throw new TenantIdInvalidError(
          'System writes to a tenant-owned collection must provide an explicit tenant id.',
        )
      }
      return { ...data, tenant: explicitTenantId }
    }

    const requestedTenantId = normalizeTenantId(incoming.tenant)
    if (existingTenantId && requestedTenantId && existingTenantId !== requestedTenantId) {
      throw new TenantScopeViolationError()
    }

    return data
  }
}
