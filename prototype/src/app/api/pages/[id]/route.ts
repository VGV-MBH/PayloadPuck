import { NextRequest, NextResponse } from "next/server";
import { payloadInstance } from "@/lib/payload";
import { canAccessTenant, NotFoundError } from "@/lib/tenant";
import { validateDraft } from "@/lib/draft";

/**
 * PATCH /api/pages/{id} — save draft (explicit + auto-save), FR-401 / T-021.
 * Optimistic concurrency: body carries the draftRev the editor last saw;
 * mismatch => 409 with latest server state (OQ-TS-3 assumption: warn + last-write-wins).
 * Nesting depth <= 3 enforced here, server-side (FR-202).
 */
export async function PATCH(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const payload = await payloadInstance();

  const { user } = await payload.auth({ headers: req.headers });
  if (!user) return NextResponse.json({ error: "Nicht angemeldet." }, { status: 401 });

  const page = await payload.findByID({ collection: "pages", id, depth: 1 }).catch(() => null);
  // 404 for foreign tenant (existence-leak safe, tech-spec §6)
  if (!page || !canAccessTenant(user, page.tenant as never)) {
    return NextResponse.json({ error: "Seite nicht gefunden." }, { status: 404 });
  }

  const body = await req.json().catch(() => null);
  if (!body || typeof body.draftRev !== "number") {
    return NextResponse.json({ error: "Ungültige Anfrage: draftRev fehlt." }, { status: 400 });
  }

  if (body.draftRev !== page.draftRev) {
    return NextResponse.json(
      { error: "Seite wurde inzwischen geändert.", latestRev: page.draftRev, latestDraft: page.draft },
      { status: 409 },
    );
  }

  const check = validateDraft(body.draft);
  if (!check.ok) {
    return NextResponse.json({ error: check.message }, { status: 400 });
  }

  const updated = await payload.update({
    collection: "pages",
    id,
    data: { draft: body.draft, draftRev: page.draftRev + 1 },
    user,
    overrideAccess: false,
  });

  return NextResponse.json({ draftRev: updated.draftRev, savedAt: new Date().toISOString() });
}

/** GET /api/pages/{id} — editor bootstrap (draft + rev). */
export async function GET(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const payload = await payloadInstance();
  const { user } = await payload.auth({ headers: req.headers });
  if (!user) return NextResponse.json({ error: "Nicht angemeldet." }, { status: 401 });

  try {
    const page = await payload.findByID({ collection: "pages", id, depth: 1 });
    if (!canAccessTenant(user, page.tenant as never)) throw new NotFoundError();
    return NextResponse.json({
      id: page.id,
      title: page.title,
      path: page.path,
      draft: page.draft ?? { content: [] },
      draftRev: page.draftRev ?? 0,
    });
  } catch {
    return NextResponse.json({ error: "Seite nicht gefunden." }, { status: 404 });
  }
}
