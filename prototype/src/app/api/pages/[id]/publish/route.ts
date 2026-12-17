import { NextRequest, NextResponse } from "next/server";
import { payloadInstance } from "@/lib/payload";
import { canAccessTenant } from "@/lib/tenant";
import { validateDraft } from "@/lib/draft";
import { beginTransaction } from "@/lib/transaction";

/**
 * POST /api/pages/{id}/publish — atomic publish, FR-403/FR-406 / T-022.
 * One transaction: draft -> published pointer + PublishEvent append.
 *
 * Transaction plumbing (Payload v3): `payload.db.beginTransaction()` returns an id that
 * MUST be passed as `req.transactionID` to the Local API calls. Passing `req.transaction`
 * (deprecated) makes Payload open a SECOND transaction — with SQLite that is instant
 * SQLITE_BUSY, with Postgres it would silently publish outside our transaction.
 *
 * Explicit action only — no scheduler exists here (FR-404).
 * CDN purge hook: placeholder (real purge wired in T-050; dev has no CDN).
 */
export async function POST(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const payload = await payloadInstance();

  const { user } = await payload.auth({ headers: req.headers });
  if (!user) return NextResponse.json({ error: "Nicht angemeldet." }, { status: 401 });

  const page = await payload.findByID({ collection: "pages", id, depth: 1 }).catch(() => null);
  if (!page || !canAccessTenant(user, page.tenant as never)) {
    return NextResponse.json({ error: "Seite nicht gefunden." }, { status: 404 });
  }

  // Allow the client to hand over its latest edits — publish = one explicit user action
  const body = await req.json().catch(() => ({}));
  const draftToPublish = body?.draft ?? page.draft;
  const check = validateDraft(draftToPublish);
  if (!check.ok) {
    return NextResponse.json({ error: check.message }, { status: 400 });
  }
  if (!draftToPublish || !(draftToPublish as { content?: unknown[] })?.content) {
    return NextResponse.json({ error: "Nichts zu veröffentlichen." }, { status: 400 });
  }

  const newRev = typeof body?.draftRev === "number" ? body.draftRev + 1 : (page.draftRev ?? 0) + 1;
  const tenantId = typeof page.tenant === "object" && page.tenant ? page.tenant.id : page.tenant;
  const publishedAt = new Date().toISOString();

  const txReq = await beginTransaction(payload).catch((err) => {
    console.error("publish-begin-failed", err);
    return null;
  });
  if (!txReq) {
    return NextResponse.json({ error: "Datenbanktransaktion konnte nicht gestartet werden." }, { status: 500 });
  }
  const transactionID = txReq.transactionID;

  try {
    await payload.update({
      collection: "pages",
      id,
      data: { draft: draftToPublish, draftRev: newRev, published: draftToPublish, publishedRev: newRev },
      user,
      overrideAccess: false,
      req: txReq,
    });
    await payload.create({
      collection: "publish-events",
      data: {
        tenant: tenantId,
        // SQLite numerische IDs: Dokument-ID verwenden, nicht den String aus der URL
        page: page.id,
        version: newRev,
        action: "publish",
        actor: user.id,
        occurredAt: publishedAt,
      },
      user,
      overrideAccess: false,
      req: txReq,
    });
    await payload.db.commitTransaction(transactionID);
  } catch (err) {
    await payload.db.rollbackTransaction(transactionID).catch(() => undefined);
    console.error("publish-failed", err);
    // Draft intact, previous published version still live (BR-B-5)
    return NextResponse.json({ error: "Veröffentlichen fehlgeschlagen — Entwurf unverändert." }, { status: 500 });
  }

  // TODO T-050: invalidate CDN cache for this path here (post-commit).
  return NextResponse.json({ version: newRev, publishedAt });
}
