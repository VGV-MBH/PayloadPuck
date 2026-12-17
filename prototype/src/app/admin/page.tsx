import Link from "next/link";
import { headers } from "next/headers";
import { payloadInstance } from "@/lib/payload";
import { canAccessTenant } from "@/lib/tenant";

/**
 * Editor overview (T-034 slim): tenant-scoped page list, login state, create-page form.
 * Server component — all queries tenant-filtered (FR-103/P-1).
 */
export default async function Admin() {
  const payload = await payloadInstance();
  const hdrs = await headers();
  const { user } = await payload.auth({ headers: hdrs });
  if (!user) return <LoginPrompt />;

  const isDev = user.role === "entwickler";
  const scope = isDev ? null : user.tenant;

  const pages = await payload.find({
    collection: "pages",
    where: isDev
      ? { deletedAt: { exists: false } }
      : { and: [{ tenant: { equals: typeof scope === "object" ? scope.id : scope } }, { deletedAt: { exists: false } }] },
    sort: "-updatedAt",
    limit: 100,
  });

  const tenants = await payload.find({ collection: "tenants", limit: 100 });

  return (
    <main style={{ maxWidth: 900, margin: "0 auto", padding: 32, fontFamily: "system-ui" }}>
      <header style={{ display: "flex", gap: 16, alignItems: "baseline", marginBottom: 24 }}>
        <h1 style={{ margin: 0, fontSize: 22 }}>Seitenübersicht</h1>
        <span style={{ color: "#666" }}>
          {user.email} · {isDev ? "Entwickler" : `Redakteur (${typeof scope === "object" ? scope?.name : "—"})`}
        </span>
        <form action="/api/logout" method="post" style={{ marginLeft: "auto" }}>
          <button type="submit">Abmelden</button>
        </form>
      </header>

      <CreatePageForm tenants={tenants.docs.map((t) => ({ id: String(t.id), name: t.name }))} isDev={isDev} />

      <h2 style={{ fontSize: 16 }}>Vorhandene Seiten ({pages.totalDocs})</h2>
      {pages.docs.length === 0 ? (
        <p>Noch keine Seiten — lege die erste an.</p>
      ) : (
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ textAlign: "left", borderBottom: "2px solid #ccc" }}>
              <th style={{ padding: 6 }}>Titel</th>
              <th style={{ padding: 6 }}>Pfad</th>
              <th style={{ padding: 6 }}>Status</th>
              <th style={{ padding: 6 }}>Aktionen</th>
            </tr>
          </thead>
          <tbody>
            {pages.docs.map((p) => (
              <tr key={String(p.id)} style={{ borderBottom: "1px solid #eee" }}>
                <td style={{ padding: 6 }}>{p.title}</td>
                <td style={{ padding: 6 }}><code>{p.path}</code></td>
                <td style={{ padding: 6 }}>
                  {p.publishedRev ? (p.draftRev !== p.publishedRev ? "Entwurf + veröffentlicht" : "Veröffentlicht") : "Nur Entwurf"}
                </td>
                <td style={{ padding: 6 }}>
                  <Link href={`/editor/${p.id}`}>Bearbeiten</Link>
                  {p.publishedRev && (
                    <> · <Link href={`/${String(p.path).replace(/^\//, "")}?tenant=werk-a`}>Ansehen</Link></>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </main>
  );
}

function CreatePageForm({ tenants, isDev }: { tenants: { id: string; name: string }[]; isDev: boolean }) {
  return (
    <details style={{ marginBottom: 24, border: "1px solid #ddd", borderRadius: 6, padding: 12 }}>
      <summary style={{ cursor: "pointer" }}>Neue Seite anlegen</summary>
      <form action="/api/pages" method="post" style={{ display: "grid", gap: 8, marginTop: 12, maxWidth: 480 }}>
        <label>
          Titel *
          <input name="title" required maxLength={200} style={{ width: "100%" }} />
        </label>
        <label>
          Pfad * (z. B. /start)
          <input name="path" required placeholder="/start" pattern="/.*" style={{ width: "100%" }} />
        </label>
        {isDev && (
          <label>
            Mandant *
            <select name="tenant" required style={{ width: "100%" }}>
              {tenants.map((t) => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
          </label>
        )}
        <button type="submit" style={{ justifySelf: "start" }}>Anlegen</button>
      </form>
    </details>
  );
}

function LoginPrompt() {
  return (
    <main style={{ maxWidth: 420, margin: "0 auto", padding: 48, fontFamily: "system-ui" }}>
      <h1>Anmelden</h1>
      <form action="/api/login" method="post" style={{ display: "grid", gap: 12 }}>
        <label>
          E-Mail
          <input name="email" type="email" required autoComplete="username" style={{ width: "100%" }} />
        </label>
        <label>
          Passwort
          <input name="password" type="password" required autoComplete="current-password" style={{ width: "100%" }} />
        </label>
        <button type="submit">Anmelden</button>
        <p style={{ color: "#666", fontSize: 13 }}>
          Test-Accounts siehe <code>npm run seed</code>-Ausgabe.
        </p>
      </form>
    </main>
  );
}
