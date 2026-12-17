import { describe, expect, it } from 'vitest'
import { normalizeId, normalizeTenantId, tenantContextFromUser } from '../../src/modules/tenant-guard'

describe('identity normalisation (§5.1)', () => {
  it('keeps string ids unchanged', () => {
    expect(normalizeId('0f8fad5b-d9cb-469f-a165-70867728950e')).toBe(
      '0f8fad5b-d9cb-469f-a165-70867728950e',
    )
  })

  it('converts numeric adapter ids to strings', () => {
    expect(normalizeId(42)).toBe('42')
  })

  it('unwraps populated relationship objects', () => {
    expect(normalizeTenantId({ id: 'tenant-a', name: 'A' })).toBe('tenant-a')
    expect(normalizeTenantId({ id: 7 })).toBe('7')
  })

  it('rejects unusable values instead of guessing', () => {
    expect(normalizeId('')).toBeNull()
    expect(normalizeId(null)).toBeNull()
    expect(normalizeId(undefined)).toBeNull()
    expect(normalizeId({})).toBeNull()
    expect(normalizeId(Number.NaN)).toBeNull()
  })
})

describe('tenant context derivation', () => {
  it('builds a context from a tenant-bound editor', () => {
    expect(
      tenantContextFromUser({ id: 'user-1', role: 'redakteur', tenant: { id: 'tenant-a' } }),
    ).toEqual({ userId: 'user-1', tenantId: 'tenant-a', role: 'redakteur' })
  })

  it('returns null for a platform user without tenant (no implicit scope)', () => {
    expect(tenantContextFromUser({ id: 'user-2', role: 'entwickler', tenant: null })).toBeNull()
  })

  it('returns null for anonymous or malformed users', () => {
    expect(tenantContextFromUser(null)).toBeNull()
    expect(tenantContextFromUser({ role: 'redakteur' })).toBeNull()
  })
})
