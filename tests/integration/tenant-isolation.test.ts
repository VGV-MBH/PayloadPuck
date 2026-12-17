import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { getPayload, type Payload } from 'payload'
import config from '../../src/payload.config'
import {
  createTenantScopedRepository,
  normalizeTenantId,
  TenantContextMissingError,
  TenantScopeViolationError,
  type TenantContext,
  type TenantScopedRepository,
} from '../../src/modules/tenant-guard'

/**
 * Proves tenant isolation against a real PostgreSQL instance.
 *
 * Run with: docker compose up -d && npm run db:migrate && npm run test:integration
 */
const run = `${Date.now().toString(36)}`

let payload: Payload
let repository: TenantScopedRepository
let tenantAId: string
let tenantBId: string
let pageAId: string
let pageBId: string
let userAId: string
let contextA: TenantContext

beforeAll(async () => {
  payload = await getPayload({ config })
  repository = createTenantScopedRepository(payload)

  const tenantA = await payload.create({
    collection: 'tenants',
    data: {
      name: `Isolation A ${run}`,
      legalEntity: 'Test',
      domain: `a-${run}.example.test`,
      status: 'active',
    },
    overrideAccess: true,
  })
  const tenantB = await payload.create({
    collection: 'tenants',
    data: {
      name: `Isolation B ${run}`,
      legalEntity: 'Test',
      domain: `b-${run}.example.test`,
      status: 'active',
    },
    overrideAccess: true,
  })

  tenantAId = String(tenantA.id)
  tenantBId = String(tenantB.id)

  const pageA = await payload.create({
    collection: 'pages',
    data: { tenant: tenantAId, title: 'A Startseite', path: '/', status: 'draft_only' },
    overrideAccess: true,
  })
  const pageB = await payload.create({
    collection: 'pages',
    data: { tenant: tenantBId, title: 'B Startseite', path: '/', status: 'draft_only' },
    overrideAccess: true,
  })

  pageAId = String(pageA.id)
  pageBId = String(pageB.id)

  const userA = await payload.create({
    collection: 'users',
    data: {
      email: `editor-a-${run}@example.test`,
      password: 'Test-Password-2026!',
      role: 'redakteur',
      tenant: tenantAId,
    },
    overrideAccess: true,
  })
  userAId = String(userA.id)

  contextA = { tenantId: tenantAId, userId: userAId, role: 'redakteur' }
})

afterAll(async () => {
  if (!payload) return

  const pages = await payload.find({
    collection: 'pages',
    where: { tenant: { in: [tenantAId, tenantBId] } },
    limit: 100,
    overrideAccess: true,
  })
  for (const page of pages.docs) {
    await payload.delete({ collection: 'pages', id: page.id, overrideAccess: true })
  }

  if (userAId) {
    await payload.delete({ collection: 'users', id: userAId, overrideAccess: true })
  }
  if (tenantAId) {
    await payload.delete({ collection: 'tenants', id: tenantAId, overrideAccess: true })
  }
  if (tenantBId) {
    await payload.delete({ collection: 'tenants', id: tenantBId, overrideAccess: true })
  }

  await payload.destroy()
})

describe('tenant isolation on the database', () => {
  it('has both tenants and both pages in the same tables', async () => {
    const tenants = await payload.find({
      collection: 'tenants',
      where: { id: { in: [tenantAId, tenantBId] } },
      overrideAccess: true,
    })
    const pages = await payload.find({
      collection: 'pages',
      where: { id: { in: [pageAId, pageBId] } },
      overrideAccess: true,
    })

    expect(tenants.docs).toHaveLength(2)
    expect(pages.docs).toHaveLength(2)
  })

  it('fails closed when the tenant context is missing', async () => {
    await expect(repository.find('pages', null)).rejects.toBeInstanceOf(
      TenantContextMissingError,
    )
  })

  it('returns only rows of the active tenant', async () => {
    const result = await repository.find('pages', contextA, {
      where: { id: { in: [pageAId, pageBId] } },
    })

    expect(result.docs.map((page) => page.id)).toEqual([pageAId])
  })

  it('resolves foreign-tenant reads to an empty result, never to 403', async () => {
    const scopedByForeignTenant = await repository.find('pages', contextA, {
      where: { tenant: { equals: tenantBId } },
    })

    expect(scopedByForeignTenant.docs).toHaveLength(0)
    expect(await repository.findByID('pages', pageBId, contextA)).toBeNull()
  })

  it('refuses cross-tenant writes and leaves the foreign row untouched', async () => {
    await expect(
      repository.update('pages', pageBId, contextA, { title: 'HIJACKED' }),
    ).rejects.toBeInstanceOf(TenantScopeViolationError)

    const foreignPage = await payload.findByID({
      collection: 'pages',
      id: pageBId,
      depth: 0,
      overrideAccess: true,
    })

    expect(foreignPage.title).toBe('B Startseite')
  })

  it('applies the same filter through Payload access control', async () => {
    const userA = await payload.findByID({
      collection: 'users',
      id: userAId,
      depth: 0,
      overrideAccess: true,
    })

    const result = await payload.find({
      collection: 'pages',
      user: userA,
      overrideAccess: false,
      where: { id: { in: [pageAId, pageBId] } },
      depth: 0,
    })

    expect(result.docs.map((page) => page.id)).toEqual([pageAId])
  })

  it('ignores a foreign tenant id supplied in the create body', async () => {
    const userA = await payload.findByID({
      collection: 'users',
      id: userAId,
      depth: 0,
      overrideAccess: true,
    })

    const created = await payload.create({
      collection: 'pages',
      user: userA,
      overrideAccess: false,
      data: {
        tenant: tenantBId,
        title: 'Spoof-Versuch',
        path: `/spoof-${run}`,
        status: 'draft_only',
      },
    })

    expect(normalizeTenantId(created.tenant)).toBe(tenantAId)

    await payload.delete({ collection: 'pages', id: created.id, overrideAccess: true })
  })
})
