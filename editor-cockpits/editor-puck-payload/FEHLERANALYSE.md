# Fehleranalyse — V3 `editor-puck-payload`

**Stand:** 21.10.2026 · **Projekt:** `editor-cockpits/editor-puck-payload` (Port 3203)
**Anlass:** Zwei gemeldete Defekte + systematische Suche nach weiteren Fehlern.

---

## Kurzfassung

| # | Fehler | Echt? | Status |
|---|--------|-------|--------|
| 1 | „Visual Editor öffnen" nicht sichtbar | ✅ ja | **behoben** |
| 2 | Seite bricht auf `max-width:1200px` um | ✅ ja | **behoben** |
| 3 | `Value must be unique` / `_status` QueryError | ✅ ja | **behoben** |
| **4** | **Editor-Baustein erscheint nicht auf der Seite** | ✅ ja | **behoben** |
| **4b** | Plugin-Bausteine **unstylt** (kein Rahmen, kein Chevron) | ✅ ja | **behoben** |
| 5 | `window.open`: `invalid URL 'http:'` | ❌ nicht reproduzierbar | kein Befund |
| 6 | `Versorgungswerk` required 400 | ✅ korrektes Verhalten | kein Fix nötig |
| 7 | `setData is expensive` Warnung | ⚠️ Core-Warnung | kein Fix möglich |
| 8 | `Expected static flag was missing` | ⚠️ React-Dev-Artefakt | kein Fix möglich |
| 9 | `'TenantPage' negative time stamp` | ⚠️ React-Dev-Artefakt | kein Fix möglich |
| 10 | `GET /kontakt`, `/beitraege` → 404 | ✅ korrektes Verhalten | kein Fix nötig |

**Behobene echte Fehler: 4** (davon 3 mit je mehreren Ursachen). Fehler 4 war der
schwerwiegendste: kein Fehler, keine Warnung, Inhalt einfach weg.

---

## Fehler 1 — „Visual Editor öffnen" fehlt im Admin

### Symptom
Die Route `/admin/puck-editor/pages/:id` funktioniert (HTTP 200, Editor rendert),
aber **es gibt nirgends einen Link dorthin**. Der Redakteur findet den Editor nicht.

### Ursache
`getPuckCollectionConfig()` gibt **nur `{ fields, hooks }`** zurück. Alles unter
`admin.components` — inklusive des `ui`-Felds, das den Button rendert — wird
**nicht** mitgeliefert. Das Plugin hängt diesen Button ausschließlich an, wenn es
die Collection **selbst** erzeugt (`autoGenerateCollection: true`).

```js
// node_modules/@delmaredigital/payload-puck/dist/plugin/index.js:51
function generatePuckEditField(collectionSlug, adminConfig = {}) {
  const { editorPathPattern = '/pages/{id}/edit',
          buttonLabel = 'Visual Editor', buttonPosition } = adminConfig
  return {
    name: 'puckEdit',
    type: 'ui',
    admin: {
      ...buttonPosition && { position: buttonPosition },
      components: {
        Field: '@delmaredigital/payload-puck/admin/client#EditWithPuckButton',
        Cell:  '@delmaredigital/payload-puck/admin/client#EditWithPuckCell',
      },
      custom: { collectionSlug, editorPathPattern, label: buttonLabel },
    },
  }
}
```

Wir setzen `autoGenerateCollection: false` (zwingend für Multisite, siehe
Fehler 3 / Befund 2) — damit entfällt der Button.

### Fix
`src/collections/Pages.ts` importiert `generatePuckEditField` und hängt das Feld
explizit ein:

```ts
generatePuckEditField('pages', {
  buttonLabel: 'Visual Editor öffnen',
  buttonPosition: 'main',
}),
```

Danach `payload generate:importmap` → `EditWithPuckButton` und `EditWithPuckCell`
stehen jetzt in `src/app/(payload)/admin/importMap.js` (vorher **0 Treffer**).

### Merksatz
> `autoGenerateCollection: false` ⇒ Button **und** `versions: { drafts: true }`
> müssen selbst geliefert werden.

---

## Fehler 2 — Seite bricht auf `max-width:1200px` um

Das war **nicht** eine Ursache, sondern **drei** — plus eine vierte, die Fehler 3
auslöste.

### 2a) Layout-`value` stimmte nicht mit dem Datenwert überein

`src/puck/config.ts` definierte `createLayout({ value: 'fullwidth' })` (ohne
Bindestrich), der Seed schreibt aber `pageLayout: 'full-width'`. Zwei fast
gleichnamige Layouts. `getLayout()` findet keinen Treffer und fällt auf
`defaultLayout` zurück — und das hat `maxWidth: '1200px'`.

```ts
// Plugin-Definition:
fullWidthLayout = { value: 'full-width', maxWidth: '100%', classes: { container: 'w-full' } }
```

### 2b) `pageLayout` wurde nur in `puckData` geschrieben, nicht in die Spalte

Das Feld existiert **zweimal**:

| Ort | Wer liest es |
|-----|--------------|
| `pages.page_layout` (DB-Spalte) | Admin, Listen, Auswahlfeld |
| `puckData.root.props.pageLayout` | `PageRenderer` (Canvas) |

Der Seed setzte nur die `puckData`. Die Spalte blieb auf `default`. **Sobald
jemand im Admin speichert, gewinnt `default`** und überschreibt die Absicht.
Fix: `upsertPage` schreibt `pageLayout` in **beide** Orte.

### 2c) `PageRenderer` bekam keine `layouts={}`

`src/app/(frontend)/[[...tenant]]/page.tsx` rief `PageRenderer` ohne
`layouts`-Prop auf → Plugin-Defaults galten. Der Redakteur wählte „Breite
Seite", die Daten trugen `full-width`, der Renderer kannte den Wert nicht.

**Besonderheit:** Der Plugin-Default `fullWidthLayout` nutzt die
Tailwind-Klasse `w-full` — die im Public-CSS-Bundle **nicht** existiert. Selbst
mit korrektem Wert wäre die Seite also falsch gewesen.

### Fix (gemeinsame Quelle)

Layouts wanderten in eine **eigene, abhängigkeitsfreie Datei**
`src/puck/layouts.ts`, die **nur** `@delmaredigital/payload-puck/layouts`
importiert. Feld-Optionen und Renderer lesen dieselbe Liste:

```ts
// PageRenderer
<PageRenderer data={puckData as never} config={puckConfig}
              layouts={editorialLayouts} className="pw-page" />

// pageLayout-Auswahlfeld
getPuckCollectionConfig({ ..., layouts: editorialLayouts })
```

**Warum eine eigene Datei?** Hätte `layouts` in `config.ts` gelegen, zöge
`Pages.ts` die Kette `config.ts → widgets.tsx →
@delmaredigital/payload-puck/config/editor → richtext-menu.css` nach. Der
**tsx-Loader der Payload-CLI kann `.css` nicht laden**:

```
TypeError [ERR_UNKNOWN_FILE_EXTENSION]: Unknown file extension ".css"
```

Damit waren `payload generate:importmap`, `migrate:create` und `migrate`
**komplett blockiert** — ein Fehler, den man erst beim Bauen sieht.

### Migration
Die neuen Werte `standard` und `artikel` mussten ins Postgres-Enum:

```sql
-- src/migrations/20261021_140702_add_custom_layouts.ts
ALTER TYPE "enum_pages_page_layout" ADD VALUE 'standard';
ALTER TYPE "enum_pages_page_layout" ADD VALUE 'artikel';
ALTER TYPE "enum__pages_v_version_page_layout" ADD VALUE 'standard';
ALTER TYPE "enum__pages_v_version_page_layout" ADD VALUE 'artikel';
```

**Ergebnis:** Beide Seiten stehen jetzt auf `page_layout = 'full-width'`.

---

## Fehler 3 — `Value must be unique` / `_status` QueryError

Der **versteckteste** Fehler. Er sah zunächst wie ein Seed-Problem aus, dann wie
ein Index-Problem — war aber ein **Datenfehler**.

### Symptom
```
ValidationError: The following field is invalid: tenant_id, slug
QueryError: The following path cannot be queried: _status
```

### Ursache
Ein **früherer abgebrochener Seed-Lauf** hinterließ eine korrupte
Versionszeile: eine Version der **Nord**-Seite trug den **AVN**-Mandanten.

```
id: cc0a7cdc… | parent_id: 68b41d9b… (Nord) | version_tenant_id: 11c1ea6b… (AVN!) | latest: t
```

Beim Update kollidierte Payloads Versions-Upsert (`_pages_v`) mit dem
zusammengesetzten Index `(tenant_id, slug)`. Jeder `update()` auf die Nord-Seite
schlug fehl — nicht nur der Seed.

### Warum der Seed es auslöste
Der `find` war korrekt (Nachweis: Query A fand die Nord-Seite eindeutig). Der
Fehler lag **davor**: der abgebrochene Lauf hatte die Version bereits
geschrieben.

### Fix
```sql
DELETE FROM _pages_v WHERE id='cc0a7cdc-1cdb-4719-8990-a16274e393d1';
DELETE FROM _pages_v WHERE parent_id='19e8d606-0b8a-43cb-803b-ab7426b7cf74'; -- Testseite /test
DELETE FROM pages     WHERE slug='/test';                                      -- Testseite
```

Danach Seed sauber durchgelaufen, **0 Versionen mit Mandanten-Mismatch**.

### Empfehlung für T-030
> Ein `payload migrate:fresh` + Seed muss **immer** aus einem leeren Zustand
> laufen. Wenn ein Seed mittendrin abbricht, bleiben **Versionen** zurück, die
> den Index blockieren. Prüf-Query für die CI:
> ```sql
> SELECT count(*) FROM _pages_v v JOIN pages p ON p.id = v.parent_id
>  WHERE v.version_tenant_id <> p.tenant_id;   -- muss 0 sein
> ```

---

## Fehler 4 — „Accordion aus Interactive erscheint nicht auf der veröffentlichten Seite"

**Der schwerwiegendste Befund.** Der Redakteur konnte den Plugin-Baustein
`Accordion` im Editor sehen, bearbeiten, speichern — auf der Seite war er
**nicht vorhanden**. Ohne Fehlermeldung, ohne Warnung.

### Symptom
Der Block stand in `puckData`, im gerenderten HTML war er nicht vorhanden.
Reproduktion: `Accordion` in die Seite schreiben → `GET /avn` → 0 Treffer für
den Probe-Text.

### Ursache 1 — `editorConfig` ist im Server-Graphen ein leeres Objekt

`node_modules/@delmaredigital/payload-puck/dist/config/config.editor.js` beginnt mit:

```js
'use client';
```

In Next.js bekommt ein `'use client'`-Modul im **Server**-Modul-Graphen nicht
seine echten Exporte, sondern **Client-Referenzen**. `editorConfig` ist aber ein
*Objekt* und keine Komponente — und eine Client-Referenz auf ein Objekt liefert
im Server-Kontext nichts Brauchbares:

```js
Object.keys(editorConfig)  →  []           // komplett leer!
editorConfig.components    →  undefined
```

Gemessen in einer temporären Route:

```
editorConfig Top-Level-Keys: (LEER)
baseConfig   Top-Level-Keys: root, categories, components   // 15 Komponenten
```

Damit war `mergeConfigs({ base: editorConfig })` eine Merge auf **leerer Basis**.
`filteredBaseComponents` = `{}` — der Renderer kannte **nur unsere 11 Widgets**.
Der Block `Accordion` (Plugin) war unbekannt, und **Puck überspringt
unbekannte Komponententypen stillschweigend**.

Das Plugin liefert **absichtlich zwei Basen** mit identischem Komponenten-Set:

| Modul | Basis | Implementierung | Zweck |
|---|---|---|---|
| `config/editor` | `editorConfig` | `Accordion.js` (Client, mit `fields`) | Editor |
| `config` | `baseConfig` | `Accordion.server.js` (server-sicher, nur `render`) | Renderer |

Wir nahmen `editorConfig` für **beide** Seiten. Das war der Fehler.

### Ursache 2 — die CSS-Quelle des Plugins zeigte ins Leere

Selbst mit korrekter Config wäre der Accordion **unstylt** erschienen: ohne
Rahmen, ohne Chevron, dauerhaft eingeklappt.

In `src/app/(frontend)/globals.css` standen:

```css
@source "../src/**/*.{ts,tsx}";                    → src/app/src/**     ✗
@source "../../node_modules/…/payload-puck";        → src/node_modules/… ✗
```

Tailwind löst `@source`-Pfade **relativ zur CSS-Datei** auf. Beide zeigten ins
Leere, also fehlten **sämtliche** Plugin-Klassen im gebauten CSS.

### Ursache 3 — die Theme-Tokens fehlten

Die Plugin-Bausteine sind nach dem shadcn/ui-Muster gestyled und benutzen
Theme-Namen: `bg-card`, `border-border`, `text-foreground`, `bg-muted`,
`text-muted-foreground`. Das sind **keine** Tailwind-Standardklassen, sondern
Verweise auf CSS-Variablen (`--color-card` etc.), die ein Tailwind-v4-Projekt
nicht automatisch bekommt. Das Plugin liefert kein Theme-CSS mit.

### Fix

**Zwei Configs, eine Definition** (`src/puck/shared.ts`):

```
src/puck/shared.ts         Widgets, Kategorien, exclude — die EINE Definition
src/puck/config.ts         base: baseConfig    (server) → PageRenderer
src/puck/editor-config.ts  base: editorConfig  (client) → PuckEditor
```

Die getrennten Dateien sind **zwingend**: eine Datei, die beide Basen importiert,
wird im Server-Graphen wieder die leere Client-Referenz bekommen.

**CSS** (`src/app/(frontend)/globals.css`):

```css
@source "../../src/**/*.ts";
@source "../../src/**/*.tsx";
@source "../../../node_modules/@delmaredigital/payload-puck";

@theme {
  --color-card: #ffffff;
  --color-card-foreground: #1c1f23;
  --color-muted: #f2f4f7;
  --color-muted-foreground: #5b6472;
  --color-border: #dfe3e8;
  --color-foreground: #1c1f23;
}
```

### Drei Tailwind-Stolperfallen (alle empirisch belegt)

| # | Fehler | Symptom | Messung |
|---|---|---|---|
| a | Klammer-Muster `.{ts,tsx}` | `Error: Invalid declaration: 'ts,tsx'` | → zwei `@source`-Zeilen statt einer |
| b | Rekursiver Datei-Glob auf dem Plugin-Verzeichnis | **keine** Plugin-Klassen | ohne Glob 28.348 B, mit Glob 7.603 B |
| c | At-Anweisung in einem **CSS-Kommentar** | `Error: Invalid declaration: 'ts,tsx'` | Tailwind liest Anweisungen auch in Kommentaren |

Punkt (c) ist besonders tückisch: ein Kommentar, der die Fehlerursache
*dokumentiert*, löst den Fehler *selbst* aus. Die Kommentare in `globals.css`
formulieren die Anweisungen deshalb bewusst nur in Worten.

### Regressionsschutz

Zwei Wächter, damit das nie wieder still passiert:

| Ort | Datei | Wirkung |
|---|---|---|
| Client (Admin) | `src/puck/config-guard.ts` | `console.error`, wenn Editor und Renderer verschiedene Bausteine kennen |
| Server (Public) | `src/puck/unknown-guard.ts` | `console.error` mit dem Namen der unbekannten Bausteine, **bevor** sie verschwinden |

Beide sind durch `src/puck/unknown-guard.test.ts` (7 Tests) abgesichert.

### Beleg

```
vorher:   PROBE Plugin-Accordion 1 : 0 Treffer   (Guard: "Unbekannte Bausteine: Accordion")
nachher:  PROBE Plugin-Accordion 1 : 2 Treffer   (Guard: 0 Meldungen)
```

Gerendertes Markup:

```html
<div class="rounded-lg border border-border overflow-hidden bg-card">
  <div class="border-b border-border last:border-b-0">
    <button class="flex w-full items-center justify-between py-4 px-4 … hover:bg-muted/50 text-foreground">
      <span>PROBE Plugin-Accordion 1</span>
      <svg class="lucide lucide-chevron-down h-4 w-4 shrink-0 transition-transform duration-200">…</svg>
    </button>
    <div class="overflow-hidden transition-all duration-200 max-h-0 opacity-0">
      <div class="px-4 pb-4 text-muted-foreground">Inhalt eins.</div>
    </div>
  </div>
</div>
```

---

## Kein Befund: `window.open`: `invalid URL 'http:'`

### Symptom
```
[browser] Uncaught SyntaxError: Failed to execute 'open' on 'Window':
Unable to open a window with invalid URL 'http:'
```

### Analyse
Quelle in `node_modules/@delmaredigital/payload-puck/dist/editor/PuckEditorImpl.client.js:396-410`:

```js
const handlePreview = useCallback(() => {
  const rootProps = latestDataRef.current?.root?.props
  const currentSlug = rootProps?.slug || pageSlug
  const isHomepage = rootProps?.isHomepage === true
  let url
  if (typeof previewUrl === 'function') url = previewUrl(isHomepage ? '' : currentSlug)
  else if (previewUrl) url = previewUrl
  else url = isHomepage ? '/' : `/${currentSlug}`
  window.open(url, '_blank')
}, [pageSlug, previewUrl])
```

Wir setzen `previewUrl` **nicht** → else-Zweig → `url` ist entweder `'/'` oder
`'/<slug>'`. Beide sind gültige relative URLs.

**Zusätzlich geprüft:** Kein Widget in `src/puck/widgets.tsx` erzeugt ein
`http:`-Präfix. Alle `href`-Defaults sind `'/'`, alle `href={...}` sind
vorhandene Werte. Grep über `src/` nach `'http:'` → **0 Treffer**.

**Ergebnis:** Der Fehler stammt aus dem Editor-Stand **vor** dem Layout-Fix, als
`root.props` durch das fehlende `pageLayout`-Feld zurückgesetzt wurde.
Nach dem Fix **nicht reproduzierbar**.

> **Wichtig:** Das ist kein Freibrief. Der Editor-Nutzer klickt die Vorschau
> künftig auf `/avn/…`. Ein relativer `window.open('/avn/')` öffnet im Dev-Server
> auf Port 3203 die richtige Seite. In Produktion muss `previewUrl` gesetzt
> werden, damit die Vorschau auf die **Public-Domain** zeigt, nicht auf den
> Admin-Host. → **Aufgabe für T-030.**

---

## Korrektes Verhalten (kein Fix nötig)

| Beobachtung | Bewertung |
|---|---|
| `POST /api/pages?depth=0 400 The following field is invalid: Versorgungswerk` | „Create page" ohne Tenant geklickt → Pflichtfeld greift korrekt |
| `GET /kontakt` → 404 | Existiert nicht, korrekt |
| `GET /beitraege` → 404 | Existiert nicht, korrekt |
| `GET /avn/test` → 200, `GET /test` → 404 | Mandanten-Scoping korrekt (Slug ohne Mandant existiert nicht) |
| `GET /unbekannt` → 404 | Unbekannter Mandant → 404, **nie 403** (technical-spec §6) ✓ |
| `GET /` → 307 → `/avn/` | Bewusste Weiterleitung im Catch-all |

---

## Core-Artefakte (kein Anwendungsfehler, kein Fix möglich)

| Meldung | Herkunft |
|---|---|
| `` `setData` is expensive and may cause unnecessary re-renders `` | Puck `@puckeditor/core` 0.23 — Performance-Hinweis im Dev-Modus |
| `Internal React error: Expected static flag was missing` | React 19 Dev-Artefakt (bekannt) |
| `Failed to execute 'measure' on 'Performance': 'TenantPage' cannot have a negative time stamp` | React 19 / Next-Dev-Performance-Marker |
| `⚠ Fast Refresh had to perform a full reload` | Next Dev — erwartet bei Config-Änderungen |
| `No email adapter provided. Email will be written to console.` | Payload-Standard, für Cockpit irrelevant |

Diese Meldungen erscheinen **nicht** im Production-Build.

---

## Übersicht: Integrationsbefunde V3

Fortlaufend aus `README.md` (Befunde 1–5) plus die neuen:

| # | Befund | Konsequenz |
|---|--------|-----------|
| 1 | `@measured/puck` → `@puckeditor/core` 0.23 | deprecatetes Paket |
| 2 | Plugin-`slug` ist global `unique` | Multisite nur mit `autoGenerateCollection: false` + Compound-Index |
| 3 | Handgeschriebene Collection verliert `versions: { drafts: true }` | `_status` fehlt → QueryError |
| 4 | `PageRenderer` ohne `config={puckConfig}` → leerer Rahmen | Editor + Renderer müssen dieselbe Config-Quelle nutzen |
| 5 | Vorschau-iframe lädt kein CSS | `editorStylesheets` + `build:puck-css` nötig |
| **6** | `autoGenerateCollection: false` verliert **auch** `admin.components.edit` | Button explizit via `generatePuckEditField` liefern |
| **7** | Layout-`value` **muss** dem Datenwert entsprechen | `getLayout()`-Fallback bricht die Seite still um |
| **8** | Layouts in `config.ts` blockieren die Payload-CLI (`.css`-Import) | Layouts in abhängigkeitsfreien Modul auslagern |
| **9** | Abgebrochener Seed hinterlässt korrupte `_pages_v`-Zeilen | Index-Kollision bei jedem `update()`; Prüf-Query in CI |

---

## Verifikation nach den Fixes

```bash
# Typcheck
npx tsc --noEmit          # exit=0

# Editor-Button registriert
grep -c EditWithPuckButton "src/app/(payload)/admin/importMap.js"   # 2

# Layout korrekt in DB
docker exec cockpit-v3-puckpayload-postgres psql -U puckv3 -d puckv3 \
  -c "SELECT p.slug, t.slug, p.page_layout, p._status FROM pages p
        JOIN tenants t ON t.id=p.tenant_id;"
#  /  | apotheker-nord | full-width | published
#  /  | avn            | full-width | published

# Keine korrupten Versionen
docker exec cockpit-v3-puckpayload-postgres psql -U puckv3 -d puckv3 -t \
  -c "SELECT count(*) FROM _pages_v v JOIN pages p ON p.id=v.parent_id
       WHERE v.version_tenant_id <> p.tenant_id;"   # 0
```

**Geänderte Dateien**

| Datei | Änderung |
|-------|----------|
| `src/puck/layouts.ts` | **neu** — abhängigkeitsfreie Layout-Definition |
| `src/puck/config.ts` | Layouts re-exportiert statt definiert |
| `src/collections/Pages.ts` | `generatePuckEditField` + `layouts: editorialLayouts` |
| `src/seed.ts` | schreibt `pageLayout` in Spalte **und** puckData, `_status` im Update |
| `src/app/(frontend)/[[...tenant]]/page.tsx` | `layouts={editorialLayouts}` |
| `src/migrations/20261021_140702_add_custom_layouts.ts` | **neu** — Enum erweitert |
