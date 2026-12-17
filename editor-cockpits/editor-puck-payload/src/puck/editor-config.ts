'use client'

import { mergeConfigs } from '@delmaredigital/payload-puck/config'
import { editorConfig } from '@delmaredigital/payload-puck/config/editor'
import type { Config as PuckConfig } from '@puckeditor/core'
import {
  EXCLUDED_COMPONENTS,
  VERSORGUNGSWERK_KATEGORIEN,
  VERSORGUNGSWERK_WIDGETS,
} from './shared'

/**
 * ============================================================
 *  EDITOR-CONFIG  (clientseitig)
 * ============================================================
 *
 * Diese Datei wird ausschließlich vom `PuckConfigProvider` importiert — also
 * im **Client**-Modul-Graphen des Admin-Bereichs.
 *
 * ── Warum eine eigene Datei und nicht dieselbe wie der Renderer ──
 *
 * `config/editor.js` des Plugins beginnt mit `'use client'`. Das ist korrekt
 * und nötig: die Editor-Komponenten tragen ihre `fields` (Eingabemasken) nur
 * in der Client-Variante, und sie sind React-Komponenten mit Interaktivität.
 *
 * Der Trick: Next.js behandelt `'use client'` **pro Importgrenze**. Im Server-
 * Graphen wird `editorConfig` zu einer Client-Referenz und ist dort ein
 * **leeres Objekt** (siehe ausführliche Erklärung in `config.ts`).
 *
 * Deshalb:
 *   `config.ts`         → server-sicher (`baseConfig`)  → PageRenderer
 *   `editor-config.ts`  → client (`editorConfig`)        → PuckEditor
 *
 * Beide entstehen aus `shared.ts` (identische Widgets, Kategorien, `exclude`).
 *
 * ── Warum `mergeConfigs` trotzdem aus `@delmaredigital/payload-puck/config` ──
 *
 * `merge.js` selbst ist **kein** `'use client'`-Modul — der Merge-Utility ist
 * in beiden Welten identisch nutzbar. Nur die `base` unterscheidet sich.
 */
export const puckEditorConfig: PuckConfig = mergeConfigs({
  base: editorConfig as PuckConfig,
  components: VERSORGUNGSWERK_WIDGETS as never,
  categories: VERSORGUNGSWERK_KATEGORIEN as never,
  exclude: EXCLUDED_COMPONENTS,
})
