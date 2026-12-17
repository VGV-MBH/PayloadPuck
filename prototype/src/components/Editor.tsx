"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Puck, type Data } from "@puckeditor/core";
import { widgetRegistry } from "@/lib/widgets";

type Props = {
  pageId: string;
  initialDraft: Data;
  initialRev: number;
  title: string;
  path: string;
};

type SaveState = "dirty" | "saving" | "saved" | "error" | "conflict";

const puckConfig = { components: widgetRegistry };

/** German editor UI strings (C-4: content + CMS UI in German, no i18n). */
const dictionary = {
  "header-publish": "Veröffentlichen",
  "header-undo": "Rückgängig",
  "header-redo": "Wiederherstellen",
  "header-toggle-leftsidebar": "Seitenleiste umschalten",
  "header-toggle-rightsidebar": "Attribute umschalten",
  "label-page": "Seite",
  "outline-empty": "Keine Elemente",
  "outline-header-title": "Gliederung",
  "action-duplicate": "Duplizieren",
  "action-delete": "Löschen",
  "drawer-category-other": "Sonstige",
  "canvas-noconfig": "Keine Konfiguration für {type}",
} as const;

/**
 * Editor shell (T-034 slim) + in-place editing (T-031) + debounced/60s auto-save (T-021).
 * Save feedback: optimistic dirty-state immediately, server confirmation measured and shown
 * (AC-15 measurement aid — production measurement is instrumented separately).
 */
export function Editor({ pageId, initialDraft, initialRev, title, path }: Props) {
  const [rev, setRev] = useState(initialRev);
  const [saveState, setSaveState] = useState<SaveState>("saved");
  const [feedbackMs, setFeedbackMs] = useState<number | null>(null);
  const latest = useRef<{ draft: Data | null; rev: number }>({ draft: null, rev: initialRev });
  const saving = useRef(false);
  const debounce = useRef<number | undefined>(undefined);

  const save = useCallback(
    async (draft: Data, expectedRev: number) => {
      if (saving.current) return;
      saving.current = true;
      setSaveState("saving");
      const t0 = performance.now();
      try {
        const res = await fetch(`/api/pages/${pageId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ draft, draftRev: expectedRev }),
        });
        if (res.status === 409) {
          setSaveState("conflict");
          return;
        }
        if (!res.ok) {
          setSaveState("error");
          return;
        }
        const data = await res.json();
        setRev(data.draftRev);
        latest.current.rev = data.draftRev;
        setSaveState("saved");
        setFeedbackMs(Math.round(performance.now() - t0));
      } catch {
        setSaveState("error");
      } finally {
        saving.current = false;
      }
    },
    [pageId],
  );

  // Auto-save: debounced 1.5 s after last change; FR-401 upper bound 60 s via interval
  useEffect(() => {
    const iv = window.setInterval(() => {
      if (latest.current.draft && saveState === "dirty" && !saving.current) {
        void save(latest.current.draft, latest.current.rev);
      }
    }, 60_000);
    return () => window.clearInterval(iv);
  }, [save, saveState]);

  const handleChange = useCallback(
    (data: Data) => {
      latest.current.draft = data;
      setSaveState("dirty");
      window.clearTimeout(debounce.current);
      debounce.current = window.setTimeout(() => {
        if (latest.current.draft) void save(latest.current.draft, latest.current.rev);
      }, 1500);
    },
    [save],
  );

  const handlePublish = useCallback(async () => {
    const draft = latest.current.draft ?? initialDraft;
    setSaveState("saving");
    try {
      const res = await fetch(`/api/pages/${pageId}/publish`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ draft, draftRev: latest.current.rev }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: "Unbekannter Fehler" }));
        alert(err.error ?? "Veröffentlichen fehlgeschlagen.");
        setSaveState("error");
        return;
      }
      const data = await res.json();
      setRev(data.version);
      latest.current.rev = data.version;
      setSaveState("saved");
      alert(`Veröffentlicht (Version ${data.version}).`);
    } catch {
      setSaveState("error");
    }
  }, [pageId, initialDraft]);

  const stateLabel: Record<SaveState, string> = {
    dirty: "Ungespeicherte Änderungen…",
    saving: "Speichert…",
    saved: "Gespeichert",
    error: "Speichern fehlgeschlagen — erneut versuchen",
    conflict: "Konflikt: Seite wurde woanders geändert",
  };

  return (
    <div style={{ height: "100vh", display: "flex", flexDirection: "column" }}>
      {/* Status bar (our own — Puck's header sits inside the canvas below) */}
      <header
        style={{
          display: "flex", alignItems: "center", gap: 16, padding: "8px 16px",
          borderBottom: "1px solid #ddd", background: "#f7f7f7", fontFamily: "system-ui",
        }}
      >
        <strong>{title}</strong>
        <code style={{ color: "#666" }}>{path}</code>
        <span role="status" aria-live="polite" style={{ marginLeft: "auto", color: saveState === "error" || saveState === "conflict" ? "#b00020" : "#333" }}>
          {stateLabel[saveState]}
        </span>
        {feedbackMs !== null && (
          <span title="Zeit bis zur Serverbestätigung des letzten Speichervorgangs" style={{ color: "#666", fontVariantNumeric: "tabular-nums" }}>
            {feedbackMs} ms
          </span>
        )}
        <button onClick={() => void save(latest.current.draft ?? initialDraft, latest.current.rev)} disabled={saveState === "saving"}>
          Entwurf speichern
        </button>
        <a href="/" style={{ marginLeft: 8 }}>Zurück</a>
      </header>
      <div style={{ flex: 1, minHeight: 0 }}>
        <Puck
          config={puckConfig}
          data={initialDraft}
          onChange={handleChange}
          onPublish={() => void handlePublish()}
          dictionary={dictionary}
          headerTitle={title}
          headerPath={path}
          height="100%"
        />
      </div>
    </div>
  );
}
