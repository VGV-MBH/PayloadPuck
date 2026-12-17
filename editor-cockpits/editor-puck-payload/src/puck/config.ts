import { baseConfig, mergeConfigs } from '@delmaredigital/payload-puck/config'
import type { Config as PuckConfig } from '@puckeditor/core'
import {
  EXCLUDED_COMPONENTS,
  VERSORGUNGSWERK_KATEGORIEN,
  VERSORGUNGSWERK_WIDGETS,
} from './shared'

/**
 * ============================================================
 *  RENDERER-CONFIG  (serverseitig)
 * ============================================================
 *
 * Diese Datei wird vom `PageRenderer` auf der **öffentlichen** Seite
 * importiert — also im **Server**-Modul-Graphen. Deshalb steht hier
 * `baseConfig` (server-sicher) und NICHT `editorConfig`.
 *
 * ── Warum `editorConfig` hier nicht verwendet werden darf ──
 *
 * `node_modules/@delmaredigital/payload-puck/dist/config/config.editor.js`
 * beginnt mit:
 *
 *     'use client';
 *
 * In Next.js bekommt ein `'use client'`-Modul im **Server**-Graphen nicht
 * seine echten Exporte, sondern **Client-Referenzen**. `editorConfig` ist
 * allerdings ein *Objekt* und keine Komponente — eine Client-Referenz auf ein
 * Objekt liefert im Server-Kontext **nichts Brauchbares**:
 *
 *     Object.keys(editorConfig)  →  []          (komplett leer!)
 *     editorConfig.components    →  undefined
 *
 * Genau das war die Ursache des „im Editor sichtbar, auf der Seite nicht"-
 * Fehlers: `mergeConfigs({ base: editorConfig })` bekam eine leere Basis,
 * `filteredBaseComponents` war `{}` — und der Renderer kannte nur unsere
 * 11 Widgets. Der Block `Accordion` (Plugin) war unbekannt, Puck übersprang
 * ihn **stillschweigend**, ohne Fehler und ohne Warnung.
 *
 * `baseConfig` aus `@delmaredigital/payload-puck/config` hat dasselbe
 * Komponenten-Set, aber mit **server-sicheren** Implementierungen
 * (`*.server.js`) — genau das, was ein `PageRenderer` braucht.
 *
 * Der Editor (`PuckConfigProvider` in `PuckProvider.tsx`) läuft im
 * **Client**-Graphen und braucht die Client-Varianten mit ihren `fields`.
 * Beide Configs entstehen aus `shared.ts` — sie können nicht auseinanderlaufen.
 *
 * WICHTIG: Diese Datei darf NICHT von einem Client-Modul importiert werden
 * (und umgekehrt). Der Editor nutzt `../puck/editor-config`.
 */
export const puckConfig: PuckConfig = mergeConfigs({
  base: baseConfig,
  components: VERSORGUNGSWERK_WIDGETS as never,
  categories: VERSORGUNGSWERK_KATEGORIEN as never,
  exclude: EXCLUDED_COMPONENTS,
})

/**
 * Layouts = Seitenvorlagen. Definiert in `./layouts.ts` — eigener, abhängigkeits-
 * freier Modul, damit die serverseitige `Pages.ts` sie importieren kann, ohne
 * React/CSS in den Payload-CLI-Loader zu ziehen (siehe Kommentar dort).
 *
 * Hier nur re-exportiert: Editor, Renderer und Collection-Feld bekommen damit
 * garantiert dieselbe Liste.
 */
export { editorialLayouts, layoutOptions } from './layouts'
