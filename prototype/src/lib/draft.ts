/**
 * Draft-tree validation (tech-spec §4.4 / FR-202): nesting depth <= 3, structure sane.
 * Runs server-side on every draft write — client validation is UX only (never trusted).
 *
 * Puck Data shape (v0.23): { root, content: ComponentData[], zones?: Record<"parentId:zoneName", ComponentData[]> }.
 * Depth: content items = depth 1; items inside a zone of an item = depth+1.
 */

export const MAX_NESTING_DEPTH = 3;

type TreeNode = { type?: string; props?: { id?: string } };

type PuckDataLike = {
  content?: TreeNode[];
  zones?: Record<string, TreeNode[] | undefined>;
};

/** Max nesting depth of a Puck draft (top-level widgets = 1). */
export function treeDepth(data: PuckDataLike): number {
  const walk = (items: TreeNode[] | undefined, depth: number): number => {
    if (!items || items.length === 0) return depth - 1;
    let max = depth;
    for (const item of items) {
      const id = item.props?.id;
      if (id) {
        // All zones parented to this item (zone key format: `${id}:${zoneName}`)
        for (const [key, zoneItems] of Object.entries(data.zones ?? {})) {
          if (key.startsWith(`${id}:`)) {
            const d = walk(zoneItems, depth + 1);
            if (d > max) max = d;
          }
        }
      }
    }
    return max;
  };
  return walk(data.content, 1);
}

export type DraftValidation =
  | { ok: true; depth: number }
  | { ok: false; reason: "depth"; message: string; depth: number }
  | { ok: false; reason: "structure"; message: string };

export function validateDraft(draft: unknown): DraftValidation {
  if (draft === null || typeof draft !== "object") {
    return { ok: false, reason: "structure", message: "Draft muss ein Objekt sein." };
  }
  const d = draft as PuckDataLike;
  if (d.content !== undefined && !Array.isArray(d.content)) {
    return { ok: false, reason: "structure", message: "Draft: content muss eine Liste sein." };
  }
  if (d.zones !== undefined && (typeof d.zones !== "object" || d.zones === null)) {
    return { ok: false, reason: "structure", message: "Draft: zones muss ein Objekt sein." };
  }
  const depth = treeDepth(d);
  if (depth > MAX_NESTING_DEPTH) {
    return {
      ok: false,
      reason: "depth",
      depth,
      message: `Verschachtelung tiefer als ${MAX_NESTING_DEPTH} Ebenen ist nicht erlaubt.`,
    };
  }
  return { ok: true, depth };
}
