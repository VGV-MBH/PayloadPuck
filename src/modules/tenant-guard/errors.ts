/**
 * Fail-closed errors for the tenant guard.
 *
 * Semantics (technical-spec §6/§9):
 * - Missing context is a programming error or missing session → never continue.
 * - Foreign-tenant access resolves to 404 (not 403) to avoid existence leaks.
 */

export type TenantGuardErrorCode =
  | 'TENANT_CONTEXT_MISSING'
  | 'TENANT_ID_INVALID'
  | 'TENANT_SCOPE_VIOLATION'
  | 'UNAUTHENTICATED'

export class TenantGuardError extends Error {
  readonly code: TenantGuardErrorCode
  readonly status: number

  constructor(code: TenantGuardErrorCode, message: string, status: number) {
    super(message)
    this.name = 'TenantGuardError'
    this.code = code
    this.status = status
  }
}

/** No user on the request. */
export class UnauthenticatedError extends TenantGuardError {
  constructor() {
    super('UNAUTHENTICATED', 'Anmeldung erforderlich.', 401)
    this.name = 'UnauthenticatedError'
  }
}

/** Tenant-scoped access was attempted without a tenant context. Fail closed. */
export class TenantContextMissingError extends TenantGuardError {
  constructor() {
    super('TENANT_CONTEXT_MISSING', 'Tenant context is required for tenant-scoped data access.', 500)
    this.name = 'TenantContextMissingError'
  }
}

/** A tenant id was missing or unusable at a write boundary. */
export class TenantIdInvalidError extends TenantGuardError {
  constructor(message = 'Tenant id is missing or invalid.') {
    super('TENANT_ID_INVALID', message, 400)
    this.name = 'TenantIdInvalidError'
  }
}

/** Resource does not belong to the active tenant → 404, no existence leak. */
export class TenantScopeViolationError extends TenantGuardError {
  constructor() {
    super('TENANT_SCOPE_VIOLATION', 'Ressource nicht gefunden.', 404)
    this.name = 'TenantScopeViolationError'
  }
}

export function isTenantGuardError(error: unknown): error is TenantGuardError {
  return error instanceof TenantGuardError
}

/** Map a guard error to a safe HTTP response; unknown errors stay generic. */
export function tenantGuardErrorResponse(
  error: unknown,
  correlationId?: string,
): Response {
  const guardError = isTenantGuardError(error)
    ? error
    : new TenantGuardError('TENANT_CONTEXT_MISSING', 'Interner Fehler.', 500)

  return Response.json(
    {
      type: guardError.code,
      title: guardError.status === 404 ? 'Nicht gefunden' : 'Fehler',
      status: guardError.status,
      detail: guardError.message,
      ...(correlationId ? { correlationId } : {}),
    },
    { status: guardError.status, headers: { 'Cache-Control': 'no-store' } },
  )
}
