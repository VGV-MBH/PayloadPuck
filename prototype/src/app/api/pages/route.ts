import { NextRequest, NextResponse } from "next/server";
import { payloadInstance } from "@/lib/payload";
import { canAccessTenant } from "@/lib/tenant";

/**
 * POST /api/pages — create page (FR-102 / T-020 slim).
 * Path rules: starts with "/", unique per tenant, reserved prefixes blocked (tech-spec §4.4).
 * Entwickler may pick tenant; Redakteur is forced to her own (P-2).
 */
const RESERVED = ["/admin", "/api", "/editor"];

export async function POST(req: NextRequest) {
  const payload = await payloadInstance();
  const { user } = await payload.auth({ headers: req.headers });
  if (!user) return NextResponse.redirect(new URL("/", req.url), 303);

  const form = await req.formData();
  const title = String(form.get("title") ?? "").trim();
  let path = String(form.get("path") ?? "").trim();
  const tenantForm = form.get("tenant");

  if (!title || !path) {
    return NextResponse.json({ error: "Titel und Pfad sind Pflichtfelder." }, { status: 400 });
  }
  if (!path.startsWith("/")) path = "/" + path;
  if (RESERVED.some((r) => path === r || path.startsWith(r + "/"))) {
    return NextResponse.json({ error: "Pfad ist reserviert." }, { status: 400 });
  }

  let tenantId: string;
  if (user.role === "entwickler") {
    if (!tenantForm) return NextResponse.json({ error: "Mandant fehlt." }, { status: 400 });
    tenantId = String(tenantForm);
  } else {
    const own = user.tenant;
    tenantId = typeof own === "object" && own ? String(own.id) : String(own ?? "");
    if (!tenantId) return NextResponse.json({ error: "Kein Mandant zugeordnet." }, { status: 403 });
  }

  const tenants = await payload.find({ collection: "tenants", where: { id: { equals: tenantId } }, limit: 1 });
  if (!tenants.docs[0] || !canAccessTenant(user, tenants.docs[0].id as never)) {
    return NextResponse.json({ error: "Mandant nicht gefunden." }, { status: 404 });
  }

  const dup = await payload.find({
    collection: "pages",
    where: { and: [{ tenant: { equals: tenantId } }, { path: { equals: path } }] },
    limit: 1,
  });
  if (dup.docs.length > 0) {
    return NextResponse.json({ error: "Pfad existiert bereits." }, { status: 409 });
  }

  const page = await payload.create({
    collection: "pages",
    data: {
      tenant: tenantId,
      title,
      path,
      draft: { content: [] },
      draftRev: 0,
    },
  });

  return NextResponse.redirect(new URL(`/editor/${page.id}`, req.url), 303);
}
