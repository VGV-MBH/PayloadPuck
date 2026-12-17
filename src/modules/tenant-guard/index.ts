export {
  isPlatformUser,
  normalizeId,
  normalizeTenantId,
  requireTenantContext,
  tenantContextFromRequest,
  tenantContextFromUser,
} from './context'
export type { Role, TenantContext } from './context'

export {
  denyAll,
  ownTenantRead,
  platformAdminOnly,
  platformOnly,
  tenantFieldWrite,
  tenantScopedCreate,
  tenantScopedMutation,
  tenantScopedRead,
} from './access'

export {
  TenantContextMissingError,
  TenantGuardError,
  TenantIdInvalidError,
  TenantScopeViolationError,
  UnauthenticatedError,
  isTenantGuardError,
  tenantGuardErrorResponse,
} from './errors'
export type { TenantGuardErrorCode } from './errors'

export { enforceTenantOnWrite } from './hooks'
export { createTenantScopedRepository } from './repository'
export type { ScopedFindOptions, TenantScopedRepository } from './repository'
