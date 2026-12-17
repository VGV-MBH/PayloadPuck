'use client'

import { PuckConfigProvider } from '@delmaredigital/payload-puck/client'
import type { ReactNode } from 'react'
import { useEffect } from 'react'
import { editorialLayouts } from '@/puck/config'
import { puckEditorConfig } from '@/puck/editor-config'
import { assertConfigsMatch } from '@/puck/config-guard'

/**
 * Registriert die Puck-Konfiguration als React-Context.
 *
 * Der Puck-Editor lebt im Payload-Admin (Plugin-Ansicht
 * `/admin/puck-editor/pages/:id`). Diese Ansicht ist ein Client-Baum — sie kann
 * die Konfiguration (enthält React-Komponenten) nicht serialisiert vom Server
 * erhalten. Deshalb wird sie HIER registriert und über
 * `admin.components.providers` in die Payload-Config eingehängt.
 *
 * `layouts` reichen wir mit, damit der Editor Kopf-/Fußzeile der Zielseite im
 * Vorschau-iframe zeigt.
 *
 * WICHTIG: `puckEditorConfig` — NICHT `puckConfig`.
 *
 * `puckEditorConfig` (aus `@/puck/editor-config`) baut auf den Client-Varianten
 * des Plugins auf (Felder, Interaktivität) — nur die darf der Editor benutzen.
 * `puckConfig` (aus `@/puck/config`) ist die server-sichere Variante für den
 * `PageRenderer` auf der öffentlichen Seite.
 *
 * Beide werden aus `@/puck/shared` gebaut und enthalten daher garantiert
 * dieselben Komponenten-Schlüssel. Der Import MUSS hier aus
 * `@/puck/editor-config` kommen: `config.ts` ist ein Server-Modul und würde
 * den Renderer-Config liefern — mit serverseitigen Komponenten ohne Felder.
 */
export default function PuckProvider({ children }: { children: ReactNode }) {
  /**
   * Regressionsschutz: Editor- und Renderer-Config müssen dieselben
   * Komponenten kennen. Puck überspringt unbekannte Blöcke stillschweigend —
   * der Redakteur sieht den Baustein, auf der Seite fehlt er. Dieser Guard
   * schreit im Dev-Modus in die Browser-Konsole, sobald das passiert.
   */
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production') assertConfigsMatch()
  }, [])

  return (
    <PuckConfigProvider config={puckEditorConfig} layouts={editorialLayouts}>
      {children}
    </PuckConfigProvider>
  )
}
