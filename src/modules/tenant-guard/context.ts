import type { PayloadRequest } from 'payload'
import { UnauthenticatedError } from './errors'

export type Role = 'entwickler' | 'redakteur'

/** Immutable tenant scope for one request or one unit of work. */
export interface TenantContext {
  readonly tenantId: string
  readonly userId: string
  readonly role: Role
}

/**
 * Single normalisation boundary for ids (technical-spec §5.1).
 *
 * Payload may hand us a populated relationship object or a numeric adapter id in
 * development; business code must only ever see a string. This is the one place
 * that conversion happens.
 */
export function normalizeId(value: unknown): string | null {
  if (typeof value === 'string') return value.length > 0 ? value : null
  if (typeof value === 'number' && Number.isFinite(value)) return String(value)
  if (value && typeof value === 'object' && 'id' in value) {
    return normalizeId((value as { id?: unknown }).id)
  }
  return null
}

/** Alias with intent: relationship values are ids, too. */
export const normalizeTenantId = normalizeId

interface GuardUser {
  id?: unknown
  role?: unknown
  tenant?: unknown
}

/** Derive the tenant context from a Payload user. Returns null when not tenant-bound. */
export function tenantContextFromUser(user: unknown): TenantContext | null {
  if (!user || typeof user !== 'object') return null

  const candidate = user as GuardUser
  const userId = normalizeId(candidate.id)
  const tenantId = normalizeTenantId(candidate.tenant)

  if (!userId || !tenantId) return null

  return {
    tenantId,
    userId,
    role: candidate.role === 'entwickler' ? 'entwickler' : 'redakteur',
  }
}

/** Derive the tenant context from a request. Never trusts URL or body values. */
export function tenantContextFromRequest(req: PayloadRequest): TenantContext | null {
  return tenantContextFromUser(req.user)
}

/** Fail closed: no session → 401, no tenant-bound user → 401. */
export function requireTenantContext(req: PayloadRequest): TenantContext {
  const context = tenantContextFromRequest(req)
  if (!context) throw new UnauthenticatedError()
  return context
}

/** Platform scope is reserved for Entwickler and never implies a tenant scope. */
export function isPlatformUser(req: PayloadRequest): boolean {
  const user = req.user as { role?: unknown } | null | undefined
  return user?.role === 'entwickler'
}
