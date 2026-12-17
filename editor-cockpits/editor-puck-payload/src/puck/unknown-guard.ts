import type { Config as PuckConfig } from '@puckeditor/core'

/**
 * ============================================================
 *  UNKNOWN-BLOCK-GUARD
 * ============================================================
 *
 * Puck überspringt einen Block, dessen Typ die Config nicht kennt,
 * **stillschweigend** — ohne Fehler, ohne Warnung. Der Block bleibt in
 * `puckData` stehen, erscheint aber nie auf der Seite.
 *
 * Für den Redakteur ist das der schlimmste Fehler, den es geben kann: Er
 * arbeitet, speichert, veröffentlicht — und der Inhalt ist weg. Es sieht aus
 * wie ein Systemfehler, aber die Daten sind da.
 *
 * Real passiert mit dem Plugin-`Accordion`: `editorConfig` ist ein
 * `'use client'`-Modul und wird im Server-Graphen zu einer leeren
 * Client-Referenz. Die Renderer-Config kannte dadurch nur unsere eigenen
 * Widgets — der `Accordion`-Block war unbekannt und verschwand.
 *
 * Diese Funktion prüft die Block-Typen gegen die Config, damit wir das
 * **laut** melden statt still zu verlieren.
 */

type PuckContentItem = { type?: string }
type PuckDataLike = {
  content?: PuckContentItem[]
  root?: { content?: PuckContentItem[] }
  zones?: Record<string, { content?: PuckContentItem[] }>
}

/**
 * Sammelt alle Block-Typen, die in den Daten vorkommen.
 * Berücksichtigt `content`, `root.content` und alle `zones`.
 */
export function collectUsedComponentTypes(data: unknown): string[] {
  if (!data || typeof data !== 'object') return []
  const d = data as PuckDataLike
  const types: string[] = []

  const push = (items?: PuckContentItem[]) => {
    for (const item of items ?? []) {
      if (item?.type) types.push(item.type)
    }
  }

  push(d.content)
  push(d.root?.content)
  for (const zone of Object.values(d.zones ?? {})) {
    push(zone?.content)
  }

  return Array.from(new Set(types))
}

/**
 * Findet die Block-Typen, die die Config NICHT kennt.
 *
 * @param data   Der `puckData`-Inhalt der Seite
 * @param config Die Config, mit der gerendert wird
 */
export function collectUnknownComponentTypes(data: unknown, config: PuckConfig): string[] {
  const known = new Set(Object.keys(config.components ?? {}))
  return collectUsedComponentTypes(data).filter((type) => !known.has(type))
}
