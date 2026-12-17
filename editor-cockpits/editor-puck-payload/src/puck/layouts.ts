import { createLayout, mergeLayouts, DEFAULT_LAYOUTS } from '@delmaredigital/payload-puck/layouts'

/**
 * ============================================================
 *  SEITEN-LAYOUTS — die EINE Quelle für Feld UND Renderer
 * ============================================================
 *
 * WARUM DIESE DATEI EIGENE DATEI IST (und nicht in `config.ts` steht):
 *
 * Die Layouts werden an ZWEI Stellen gebraucht:
 *
 *   1. serverseitig, in `src/collections/Pages.ts` — als `options` des
 *      `pageLayout`-Auswahlfelds (Payload-CLI, Migrationen, Admin)
 *   2. clientseitig/renderseitig, in `config.ts` + `PageRenderer`
 *
 * Läge diese Definition in `config.ts`, zöge `Pages.ts` über
 * `config.ts → widgets.tsx → @delmaredigital/payload-puck/config/editor`
 * eine Kette nach, die am Ende `richtext-menu.css` importiert. Der
 * tsx-Loader der Payload-CLI kann `.css` NICHT laden:
 *
 *     TypeError [ERR_UNKNOWN_FILE_EXTENSION]: Unknown file extension ".css"
 *
 * Damit wären `payload generate:importmap`, `migrate:create` und `migrate`
 * komplett blockiert. Diese Datei importiert deshalb NUR
 * `@delmaredigital/payload-puck/layouts` — kein React, kein CSS, kein Widget.
 *
 * ── `value` MUSS dem Datenwert entsprechen ──
 *
 * Der Seed schreibt `pageLayout: 'full-width'`. Definieren wir daneben ein
 * `'fullwidth'`, entstehen ZWEI Layouts mit fast gleichem Namen. `getLayout()`
 * findet dann nur eines von beiden und fällt sonst auf `defaultLayout`
 * (max-width: 1200px) zurück — genau so entstand eine 1200px-breite Seite,
 * obwohl „Breite Seite" gewählt war.
 *
 * `default` und `landing` bleiben erhalten: sie stehen so in bestehenden
 * Datensätzen. Sie zu entfernen würde `getLayout()` auf den ersten
 * Listen-Eintrag zurückfallen lassen — ein stiller Umbruch.
 */
export const editorialLayouts = mergeLayouts(DEFAULT_LAYOUTS, [
  createLayout({
    value: 'full-width',
    label: 'Breite Seite',
    description: 'Für Key-Visuals und Tabellen.',
    fullWidth: true,
  }),
  createLayout({
    value: 'standard',
    label: 'Standardseite',
    description: 'Inhaltsbereich 1160px, zentriert.',
    maxWidth: '1160px',
  }),
  createLayout({
    value: 'artikel',
    label: 'Artikel / Textseite',
    description: 'Schmale Lesespalte (720px).',
    maxWidth: '720px',
  }),
])

/** Kompakte Liste für Auswahlfelder. */
export const layoutOptions = editorialLayouts.map((l) => ({ label: l.label, value: l.value }))
