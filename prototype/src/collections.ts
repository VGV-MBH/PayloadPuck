import type { CollectionConfig, Where } from "payload";

/**
 * Payload v3 collection access — access functions receive `{ req, id, data }` (no `doc`),
 * so tenant scoping is expressed as a returned `Where` query (list + single-doc filtering)
 * or as a boolean. Route handlers perform the explicit canAccessTenant() guard (T-004).
 */

type SessionUser = {
  id: string | number;
  role?: "redakteur" | "entwickler" | string;
  tenant?: { id: string | number } | string | number | null;
} | null | undefined;

/** BR-B-1/B-2: Redakteur = Where(tenant = own) · Entwickler = true · anonymous = false. */
function tenantScope(user: SessionUser): Where | boolean {
  if (!user) return false;
  if (user.role === "entwickler") return true;
  const t = user.tenant;
  const tid = typeof t === "object" && t !== null ? t.id : t;
  if (!tid) return false; // Redakteur without tenant => no access (defense in depth)
  return { tenant: { equals: tid } };
}

/** Users — Redakteur bound to exactly one tenant (BR-2); Entwickler may be platform-scope (tenant = null). */
export const Users: CollectionConfig = {
  slug: "users",
  auth: true,
  fields: [
    { name: "role", type: "select", required: true, options: ["redakteur", "entwickler"], defaultValue: "redakteur" },
    // null ONLY for entwickler (P-2 / BR-2)
    { name: "tenant", type: "relationship", relationTo: "tenants", required: false },
  ],
  access: {
    read: ({ req: { user } }) => Boolean(user),
    create: ({ req: { user } }) => user?.role === "entwickler",
    update: ({ req: { user } }) => user?.role === "entwickler",
    delete: ({ req: { user } }) => user?.role === "entwickler",
  },
};

/** Tenants — one fund organization = one public website (BR-1). */
export const Tenants: CollectionConfig = {
  slug: "tenants",
  fields: [
    { name: "name", type: "text", required: true },
    { name: "domain", type: "text", required: true, unique: true },
  ],
  access: {
    read: ({ req: { user } }) => Boolean(user),
    create: ({ req: { user } }) => user?.role === "entwickler",
    update: ({ req: { user } }) => user?.role === "entwickler",
    delete: () => false,
  },
};

/**
 * Pages — draft + published pointer per page (FR-405 core: exactly one draft, one published).
 * draftRev = optimistic concurrency token (OQ-TS-3: last-write-wins + 409 warning).
 * deletedAt set => trash (T-024 boundary; no purge in prototype).
 */
export const Pages: CollectionConfig = {
  slug: "pages",
  fields: [
    { name: "tenant", type: "relationship", relationTo: "tenants", required: true },
    { name: "title", type: "text", required: true },
    { name: "path", type: "text", required: true },
    { name: "draft", type: "json", required: false },
    { name: "draftRev", type: "number", defaultValue: 0 },
    { name: "published", type: "json", required: false },
    { name: "publishedRev", type: "number", required: false },
    { name: "deletedAt", type: "date", required: false },
  ],
  access: {
    // BR-B-1: read/update filtered to session tenant at query level (Where return)
    read: ({ req: { user } }) => tenantScope(user),
    update: ({ req: { user } }) => tenantScope(user),
    delete: ({ req: { user } }) => user?.role === "entwickler",
    create: ({ req: { user } }) => Boolean(user), // tenant of body validated in handler (T-020)
  },
};

/** PublishEvents — append-only publish/unpublish audit (FR-406). Actor anonymization out of slice (T-062). */
export const PublishEvents: CollectionConfig = {
  slug: "publish-events",
  fields: [
    { name: "tenant", type: "relationship", relationTo: "tenants", required: true },
    { name: "page", type: "relationship", relationTo: "pages", required: true },
    { name: "version", type: "number", required: true },
    { name: "action", type: "select", options: ["publish", "unpublish", "restore"], required: true },
    { name: "actor", type: "relationship", relationTo: "users", required: true },
    { name: "occurredAt", type: "date", required: true },
  ],
  access: {
    read: ({ req: { user } }) => user?.role === "entwickler",
    create: ({ req: { user } }) => Boolean(user),
    update: () => false, // append-only (NFR-108-style)
    delete: () => false, // append-only
  },
};
