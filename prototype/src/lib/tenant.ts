import type { User } from "payload";

/** Prototype scope check (BR-B-1/B-2): returns tenant id string or null for platform-scope Entwickler. */
export function tenantOf(user: User & { role?: string; tenant?: { id: string } | string | null }): string | null {
  if (user.role === "entwickler") return null; // platform scope, audited in T-014 (out of slice)
  const t = user.tenant;
  if (!t) return null;
  return typeof t === "string" ? t : t.id;
}

/** True if the user may act on a document of the given tenant. */
export function canAccessTenant(
  user: (User & { role?: string; tenant?: { id: string } | string | null }) | null,
  tenantId: string | { id: string },
): boolean {
  if (!user) return false;
  const scope = tenantOf(user);
  if (scope === null) return user.role === "entwickler";
  return scope === (typeof tenantId === "string" ? tenantId : tenantId.id);
}

/** 404 (not 403) for cross-tenant access — existence-leak safe (tech-spec §6 convention). */
export class NotFoundError extends Error {}
