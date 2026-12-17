import type {
  CollectionSlug,
  DataFromCollectionSlug,
  PaginatedDocs,
  Payload,
  RequiredDataFromCollectionSlug,
  Where,
} from 'payload'
import type { TenantContext } from './context'
import { TenantContextMissingError, TenantScopeViolationError } from './errors'

export interface ScopedFindOptions {
  where?: Where
  limit?: number
  page?: number
  sort?: string
  depth?: number
}

type Identified<T> = T & { id: string }

/**
 * The only sanctioned data path for tenant-owned collections.
 *
 * Callers must pass a tenant context. The tenant filter is always added by the
 * repository; a caller-supplied `tenant` filter can only narrow the result, never
 * widen it. A missing context throws — fail closed (technical-spec §9).
 *
 * Payload's local-API generics differ per collection, so the write boundaries
 * narrow `data` to `Record<string, unknown>` internally. The tenant id is always
 * (re)written from the session there — no caller can widen its own scope.
 */
export function createTenantScopedRepository(payload: Payload) {
  function requireScope(context: TenantContext | null | undefined): TenantContext {
    if (!context?.tenantId) throw new TenantContextMissingError()
    return context
  }

  function scopedWhere(tenantId: string, where?: Where): Where {
    return {
      and: [{ tenant: { equals: tenantId } }, ...(where ? [where] : [])],
    }
  }

  return {
    /** List documents of the active tenant. Foreign ids simply produce zero rows. */
    async find<T extends CollectionSlug>(
      collection: T,
      context: TenantContext | null | undefined,
      options: ScopedFindOptions = {},
    ): Promise<PaginatedDocs<Identified<DataFromCollectionSlug<T>>>> {
      const scope = requireScope(context)

      return payload.find({
        collection,
        where: scopedWhere(scope.tenantId, options.where),
        limit: options.limit ?? 100,
        page: options.page,
        sort: options.sort,
        depth: options.depth ?? 0,
        overrideAccess: true,
      })
    },

    /** Read one document by id, scoped. Returns null for foreign ids (→ 404 upstream). */
    async findByID<T extends CollectionSlug>(
      collection: T,
      id: string,
      context: TenantContext | null | undefined,
    ): Promise<Identified<DataFromCollectionSlug<T>> | null> {
      const result = await this.find(collection, context, {
        where: { id: { equals: id } },
        limit: 1,
      })

      return result.docs[0] ?? null
    },

    /**
     * Create a document. The tenant id comes from the session, never from the caller:
     * a `tenant` field in `data` is overwritten here.
     */
    async create<T extends CollectionSlug>(
      collection: T,
      context: TenantContext | null | undefined,
      data: RequiredDataFromCollectionSlug<T> | Record<string, unknown>,
    ): Promise<Identified<DataFromCollectionSlug<T>>> {
      const scope = requireScope(context)
      const scopedData = {
        ...(data as Record<string, unknown>),
        tenant: scope.tenantId,
      }

      const options = {
        collection,
        data: scopedData,
        overrideAccess: true,
        // Payload's per-collection generics are conditional; the tenant id is
        // injected here and nowhere else, so the narrow cast stays local.
      } as unknown as Parameters<Payload['create']>[0]

      return (await payload.create(options)) as Identified<DataFromCollectionSlug<T>>
    },

    /** Update only if the document belongs to the active tenant. */
    async update<T extends CollectionSlug>(
      collection: T,
      id: string,
      context: TenantContext | null | undefined,
      data: Record<string, unknown>,
    ): Promise<Identified<DataFromCollectionSlug<T>>> {
      const scope = requireScope(context)
      const existing = await this.findByID(collection, id, scope)
      if (!existing) throw new TenantScopeViolationError()

      const scopedData = { ...data, tenant: scope.tenantId }

      const options = {
        collection,
        id: existing.id,
        data: scopedData,
        overrideAccess: true,
      } as unknown as Parameters<Payload['update']>[0]

      return (await payload.update(options)) as Identified<DataFromCollectionSlug<T>>
    },

    /** Delete only if the document belongs to the active tenant. */
    async delete<T extends CollectionSlug>(
      collection: T,
      id: string,
      context: TenantContext | null | undefined,
    ): Promise<Identified<DataFromCollectionSlug<T>>> {
      const scope = requireScope(context)
      const existing = await this.findByID(collection, id, scope)
      if (!existing) throw new TenantScopeViolationError()

      return (await payload.delete({
        collection,
        id: existing.id,
        overrideAccess: true,
      })) as Identified<DataFromCollectionSlug<T>>
    },
  }
}

export type TenantScopedRepository = ReturnType<typeof createTenantScopedRepository>
