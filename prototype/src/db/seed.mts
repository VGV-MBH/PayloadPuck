/**
 * Seed (T-003/T-004 proof data): 2 tenants, 1 Redakteur + 1 Entwickler per isolation demo,
 * 1 page per tenant with sample draft.
 * Run: npm run seed
 */
import config from "../payload.config";
import { getPayload } from "payload";

async function main() {
  const payload = await getPayload({ config });

  const tenantA =
    (await payload.find({ collection: "tenants", where: { domain: { equals: "werk-a.local" } }, limit: 1 })).docs[0] ??
    (await payload.create({ collection: "tenants", data: { name: "Werk A", domain: "werk-a.local" } }));

  const tenantB =
    (await payload.find({ collection: "tenants", where: { domain: { equals: "werk-b.local" } }, limit: 1 })).docs[0] ??
    (await payload.create({ collection: "tenants", data: { name: "Werk B", domain: "werk-b.local" } }));

  async function ensureUser(email: string, password: string, role: "redakteur" | "entwickler", tenant: string | number | null) {
    const existing = await payload.find({ collection: "users", where: { email: { equals: email } }, limit: 1 });
    if (existing.docs[0]) return existing.docs[0];
    return payload.create({ collection: "users", data: { email, password, role, tenant } as never });
  }

  const redA = await ensureUser("redakteur-a@werk-a.local", "Prototype!Passw0rd123", "redakteur", tenantA.id);
  const redB = await ensureUser("redakteur-b@werk-b.local", "Prototype!Passw0rd123", "redakteur", tenantB.id);
  const dev = await ensureUser("entwickler@example.local", "Prototype!Passw0rd123", "entwickler", null);

  async function ensurePage(tenant: string | number, title: string, path: string) {
    const existing = await payload.find({
      collection: "pages",
      where: { and: [{ tenant: { equals: tenant } }, { path: { equals: path } }] },
      limit: 1,
    });
    if (existing.docs[0]) return existing.docs[0];
    // Puck Data shape: { root, content: [{ type, props: { id, ... } }], zones: { "parentId:zoneName": [...] } }
    const draft = {
      root: { props: {} },
      content: [
        { type: "heading", props: { id: "seed-h1", text: `${title} — Startseite`, level: "h1" } },
        { type: "twoColumns", props: { id: "seed-cols" } },
        { type: "text", props: { id: "seed-t1", body: "Willkommen bei " + title + "." } },
      ],
      zones: {
        "seed-cols:left": [
          { type: "heading", props: { id: "seed-lh", text: "Linke Spalte", level: "h2" } },
        ],
        "seed-cols:right": [
          { type: "text", props: { id: "seed-rt", body: "Inhalt rechts." } },
        ],
      },
    };
    return payload.create({ collection: "pages", data: { tenant, title, path, draft, draftRev: 1 } as never });
  }

  await ensurePage(tenantA.id, "Startseite Werk A", "/");
  await ensurePage(tenantB.id, "Startseite Werk B", "/");

  console.log("Seed fertig. Accounts:");
  console.log("  Redakteur Werk A: redakteur-a@werk-a.local / Prototype!Passw0rd123");
  console.log("  Redakteur Werk B: redakteur-b@werk-b.local / Prototype!Passw0rd123");
  console.log("  Entwickler:       entwickler@example.local / Prototype!Passw0rd123");
  console.log(`  Tenants: ${tenantA.id} (Werk A), ${tenantB.id} (Werk B)`);
  console.log("Nächster Schritt: npm run dev → http://localhost:3000/admin");
}

main().then(
  () => process.exit(0),
  (e) => {
    console.error("SEED-FAILED:", JSON.stringify(e?.data ?? e?.message ?? e, null, 2));
    process.exit(1);
  },
);
