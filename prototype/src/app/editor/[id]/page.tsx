import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { payloadInstance } from "@/lib/payload";
import { canAccessTenant } from "@/lib/tenant";
import { Editor } from "@/components/Editor";

/**
 * /editor/{id} — server-side gate first (404 for foreign tenant), then client Puck shell.
 * Editing view IS the draft preview (FR-402 single preview semantics — draft badge in Editor).
 */
export default async function EditorPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const payload = await payloadInstance();
  const hdrs = await headers();
  const { user } = await payload.auth({ headers: hdrs });
  if (!user) notFound();

  let page;
  try {
    page = await payload.findByID({ collection: "pages", id, depth: 1 });
  } catch {
    notFound();
  }
  if (!page || !canAccessTenant(user, page.tenant as never)) notFound();

  const isDraftBadge = !(page.publishedRev && page.publishedRev === page.draftRev);

  return (
    <div style={{ position: "relative", height: "100vh" }}>
      {isDraftBadge && (
        <div
          style={{
            position: "absolute", zIndex: 9999, top: 44, right: 16,
            background: "#b00020", color: "#fff", padding: "4px 10px",
            borderRadius: 4, fontSize: 12, pointerEvents: "none", fontFamily: "system-ui",
          }}
          aria-live="polite"
        >
          ENTWURF — öffentlich nicht sichtbar
        </div>
      )}
      <Editor
        pageId={String(page.id)}
        initialDraft={(page.draft ?? { content: [] }) as never}
        initialRev={page.draftRev ?? 0}
        title={page.title}
        path={page.path}
      />
    </div>
  );
}
