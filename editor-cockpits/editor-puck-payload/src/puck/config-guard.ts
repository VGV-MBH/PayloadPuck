'use client'

import { puckEditorConfig } from './editor-config'
import { puckConfig } from './config'

/**
 * ============================================================
 *  KONFIGURATIONS-GUARD  (Entwicklungswerkzeug)
 * ============================================================
 *
 * Prüft, dass Editor- und Renderer-Config **dieselben** Komponenten kennen.
 *
 * Warum das nötig ist: Puck überspringt einen Block, dessen Typ die Config
 * nicht kennt, **stillschweigend** — ohne Fehler, ohne Warnung. Der
 * Redakteur sieht den Baustein im Editor, speichert, veröffentlicht — und
 * der Inhalt ist weg. Genau das ist passiert (Plugin-`Accordion`).
 *
 * Dieser Guard ist die Regressionssicherung dafür. Er läuft im Dev-Modus im
 * Browser-Konsole des Admin-Bereichs und schreit, sobald die beiden Configs
 * auseinanderlaufen.
 *
 * Aufruf (in `PuckProvider.tsx`):
 *   if (process.env.NODE_ENV !== 'production') assertConfigsMatch()
 *
 * ── Warum im CLIENT und nicht im Server? ──
 *
 * `editorConfig` ist ein `'use client'`-Modul. Nur im Client-Graphen ist es
 * vollständig. Der Server sieht eine leere Client-Referenz. Der Guard MUSS
 * deshalb clientseitig laufen, um die echte Editor-Config zu prüfen.
 */

export type ConfigParityResult = {
  ok: boolean
  editorKeys: string[]
  rendererKeys: string[]
  nurImEditor: string[]
  nurImRenderer: string[]
  kategorienMitUnbekannten: { kategorie: string; fehlend: string[] }[]
}

/**
 * Vergleicht beide Configs und liefert das Ergebnis.
 * Exportiert, damit es auch in Tests aufrufbar ist.
 */
export function checkConfigParity(): ConfigParityResult {
  const editorKeys = Object.keys(puckEditorConfig.components ?? {}).sort()
  const rendererKeys = Object.keys(puckConfig.components ?? {}).sort()

  const nurImEditor = editorKeys.filter((k) => !rendererKeys.includes(k))
  const nurImRenderer = rendererKeys.filter((k) => !editorKeys.includes(k))

  // Jede Kategorie darf nur Komponenten listen, die es wirklich gibt.
  const kategorien = (puckEditorConfig.categories ?? {}) as Record<
    string,
    { components?: unknown[] }
  >
  const kategorienMitUnbekannten: { kategorie: string; fehlend: string[] }[] = []
  for (const [kategorie, cat] of Object.entries(kategorien)) {
    const fehlend = (cat.components ?? [])
      .map(String)
      .filter((c) => !editorKeys.includes(c) || !rendererKeys.includes(c))
    if (fehlend.length) kategorienMitUnbekannten.push({ kategorie, fehlend })
  }

  return {
    ok:
      nurImEditor.length === 0 &&
      nurImRenderer.length === 0 &&
      kategorienMitUnbekannten.length === 0,
    editorKeys,
    rendererKeys,
    nurImEditor,
    nurImRenderer,
    kategorienMitUnbekannten,
  }
}

/**
 * Konsolen-Warnung bei Divergenz. Im Dev-Modus aufrufen.
 */
export function assertConfigsMatch(): void {
  const r = checkConfigParity()
  if (r.ok) {
    console.info(
      `[Puck-Config] ✅ Editor und Renderer kennen dieselben ${r.editorKeys.length} Komponenten: ${r.editorKeys.join(', ')}`,
    )
    return
  }
  console.error(
    '[Puck-Config] ❌ Editor und Renderer kennen NICHT dieselben Komponenten. ' +
      'Betroffene Blöcke werden beim Rendern stillschweigend übersprungen!',
    r,
  )
}
