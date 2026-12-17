import Link from "next/link";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { Render } from "@puckeditor/core";
import { widgetRegistry } from "@/lib/widgets";
import { payloadInstance } from "@/lib/payload";

const puckConfig = { components: widgetRegistry };

/**
 * Public site route (T-050 slim): serves ONLY published content (BR-3).
 * Tenant resolution in prototype: `x-tenant` header or ?tenant= param (prod: domain -> tenant, T-050).
 * Draft/trash/unpublished => 404, never data.
 */
export default async function PublicPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug?: string[] }>;
  searchParams: Promise<{ tenant?: string }>;
}) {
  const [{ slug = [] }, sp] = await Promise.all([params, searchParams]);
  const payload = await payloadInstance();
  const hdrs = await headers();

  const tenantKey = sp.tenant || hdrs.get("x-tenant") || "";
  if (!tenantKey) return <TenantPicker />;

  const tenants = await payload.find({
    collection: "tenants",
    where: {
      or: [
        { domain: { equals: tenantKey } },
        // Prototyp-Komfort: "werk-a" trifft auch "werk-a.local" (Produktiv: Host-Matching, T-050)
        { domain: { like: `${tenantKey}.%` } },
        { name: { equals: tenantKey } },
      ],
    },
    limit: 1,
  });
  const tenant = tenants.docs[0];
  if (!tenant) return <NotFound message="Unbekannter Mandant." />;

  const wantedPath = "/" + slug.join("/");

  const pages = await payload.find({
    collection: "pages",
    where: {
      and: [
        { tenant: { equals: tenant.id } },
        { path: { equals: wantedPath } },
        { deletedAt: { exists: false } },
        { publishedRev: { exists: true } },
      ],
    },
    limit: 1,
    draft: false,
  });

  const page = pages.docs[0];
  // BR-3: draft-only / trashed / unknown path => 404 (no existence leak)
  if (!page || !page.published) return <NotFound message="Seite nicht gefunden." />;

  return (
    <main style={{ maxWidth: 900, margin: "0 auto", padding: 32, fontFamily: "system-ui" }}>
      <nav style={{ marginBottom: 24, fontSize: 14, color: "#666" }}>
        <Link href={`/?tenant=${tenantKey}`}>Start</Link> · {tenant.name}
      </nav>
      <Render config={puckConfig} data={page.published as never} />
    </main>
  );
}

function NotFound({ message }: { message: string }) {
  return (
    <main style={{ padding: 48, fontFamily: "system-ui" }}>
      <h1>404</h1>
      <p>{message}</p>
      <p><Link href="/">Zurück zur Übersicht</Link></p>
    </main>
  );
}

function TenantPicker() {
  return (
    <main style={{ padding: 48, fontFamily: "system-ui" }}>
      <h1>Prototyp — Mandant wählen</h1>
      <p>Der Prototyp löst den Mandanten über <code>?tenant=</code> (Produktiv: Domain, T-050).</p>
      <ul>
        <li><Link href="/?tenant=werk-a">Werk A</Link></li>
        <li><Link href="/?tenant=werk-b">Werk B</Link></li>
      </ul>
      <p><Link href="/admin">→ Redakteur-Login (Editor-Übersicht)</Link></p>
    </main>
  );
}
