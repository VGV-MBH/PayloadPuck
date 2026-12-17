# Cockpit-Vergleich — welcher visuelle Editor ist für Nicht-Techniker am intuitivsten?

Drei Wegwerf-Prototypen, **je ein eigenes Projekt**, gleicher Elementumfang, damit du sie
nebeneinander bedienen und vergleichen kannst. **Kein Fundament** — Referenz, nicht Produkt.
Vorbild und Begründung: `../prototype/` und `../payload-blocks-prototype/` (Entscheidung E-4).

**Vorher gelesen:** `../payload-blocks-prototype/README.md` zeigt, warum der native
Payload-Blocks-Editor (Formular) deine FR-301-Anforderung nicht erfüllt.

---

## Die Frage

> Welcher visuelle Editor ist für einen **nicht-technischen Redakteur** am intuitivsten —
> Drag & Drop, übersichtlich, selbsterklärend — **in Kombination mit Payload CMS**?

Diese Frage ist **empirisch**, nicht theoretisch. Man kann sie nur durch Bedienen beantworten.
Deshalb drei Cockpits statt einer Empfehlung.

---

## Die drei Cockpits

| # | Verzeichnis | Editor-Konzept | App-Port | Postgres | Beantwortet |
|---|---|---|---|---|---|
| **V1** | `editor-puck-only/` | Puck-Canvas, kein Payload | **3201** | **5434** | Ist Puck allein intuitiv genug? |
| **V2** | `editor-payload-native/` | Payload-Admin, poliertes Blocks-Feld | **3202** | **5435** | Reicht eine *bessere* Formular-UI? |
| **V3** | `editor-puck-payload/` | **Puck-Editor + Payload als Multisite-CMS** | **3203** | **5436** | Die echte Zielarchitektur (nach apvn.de nachgebaut) |

**Wichtig:** Alle drei bauen **dieselben 8 Elemente**, damit der Vergleich fair ist:

| Element | Typ | Warum im Set |
|---|---|---|
| Überschrift | statisch | Trivialfall — wie schnell ist der Einstieg? |
| Text (Rich-Text) | statisch | Der häufigste Redakteursfall |
| Bild | statisch | Upload + Alt-Text |
| Galerie | statisch | Mehrfach-Upload, Reihenfolge |
| **Dropdown / Select** | dynamisch | Feldtyp-Vergleich |
| **Liste** | dynamisch | Wiederholfelder (Repeater) |
| **Tabs** | dynamisch | Der A-01-Fall (Navigations-Tabs) + O-01 (Inhalt umschaltend) |
| **Accordion** | dynamisch | `<details>`-Hybrid, Interaktion ohne Client-JS |

---

## Der eine Unterschied, der alles entscheidet

Es gibt **genau zwei** Editor-Paradigmen, und alle drei Prototypen fallen in eines davon:

| Paradigma | Was der Redakteur sieht | Prototypen | FR-301? |
|---|---|---|---|
| **Formular** | Felder, Blöcke, Klapp-Panels | **V2** | ❌ (verboten) |
| **Canvas** | **die Seite selbst**, klickbar | **V1, V3** | ✅ |

`FR-301` verlangt wörtlich: *„click on any text block **rendered on the page** and edit its
content **in place** … no separate form page"*. Nur V1/V3 erfüllen das.

**V2 bauen wir trotzdem** — nicht als Kandidat, sondern als **Beweis**: Du sollst den
Formular-Pfad einmal *gut gemacht* sehen, damit du sicher bist, dass die Entscheidung gegen
ihn nicht an schlechter Umsetzung lag.

---

## Start (je Prototyp identisch)

```bash
cd <prototyp-verzeichnis>

docker compose up -d          # eigene Postgres-Instanz, eigener Port
npm ci                        # oder: npm install
npm run db:migrate
npm run seed
npm run dev                   # Port siehe Tabelle oben
```

Login-Zugang steht in der jeweiligen `README.md`.

---

## Bewertungsbogen — bitte beim Durchklicken ausfüllen

Bewerte **jeden** Prototyp auf derselben Skala. Fill this in as you go.

| Kriterium | Frage an dich | V1 | V2 | V3 |
|---|---|---|---|---|
| **1. Einstieg** | Finde ich ohne Erklärung heraus, wie ich Text ändere? | ☐ | ☐ | ☐ |
| **2. Drag & Drop** | Kann ich ein Element verschieben, ohne nachzudenken? | ☐ | ☐ | ☐ |
| **3. Übersicht** | Sehe ich jederzeit, wie die Seite aussehen wird? | ☐ | ☐ | ☐ |
| **4. Auffindbarkeit** | Finde ich das Element, das ich hinzufügen will? | ☐ | ☐ | ☐ |
| **5. Fehlertoleranz** | Passiert etwas Schlimmes, wenn ich klicke/ziehe? | ☐ | ☐ | ☐ |
| **6. Aussehen** | Wirkt es aufgeräumt oder überladen? | ☐ | ☐ | ☐ |
| **7. Bilder** | Ist ein Bild austauschen offensichtlich? | ☐ | ☐ | ☐ |
| **8. Tabs/Accordion** | Verstehe ich, was diese Elemente tun? | ☐ | ☐ | ☐ |
| **9. Speichern/Publizieren** | Ist klar, was noch offen (ungespeichert) ist? | ☐ | ☐ | ☐ |
| **10. Ohne Hilfe** | Könnte ein Redakteur das nach 5 Minuten? | ☐ | ☐ | ☐ |

Skala: **1 = unbrauchbar · 3 = geht mit Einweisung · 5 = selbsterklärend**

**Abnahmekriterium (aus `../docs/requirements.md` AC-14):**
Mittelwert der Frage *„Bearbeiten ist mindestens so einfach wie in Scrivito"* muss **≥ 4,0** sein.

---

## Ergebnis V3 (bereits verifiziert)

V3 läuft live auf **3203** und wurde gegen die echten Routen geprüft:

| Prüfung | Ergebnis |
|---|---|
| `GET /avn` | **200**, 53 KB, enthält `Versorgungswerk AVN`, `816002-0`, `<details>` ×4 |
| `GET /apotheker-nord` | **200**, 54 KB, enthält `Versorgungswerk Nord`, `040 123456` |
| `GET /admin` | **200** (Payload-Admin) |
| `GET /admin/puck-editor/pages/:id` | **200**, 47 KB |
| `GET /api/puck/pages/:id` (Plugin-CRUD) | **200** |
| `GET /` | 307 → `/avn/` |
| `GET /unbekannt` | **404** (nie 403 — technical-spec §6) |
| `puckData` je Mandant | 10 Blöcke: `HeaderBar, CookieBanner, HeroSlider, Tabs, QuickLinks, TextBlock, TeaserGrid, ButtonRow, AccordionFaq, DropdownNav` |
| Beide Mandanten mit `slug = /` | ✅ → zusammengesetzter Index `(tenant, slug)` funktioniert |

### Elf Integrationspunkte, die man nur beim Bauen findet

Die ersten fünf entstanden beim Erstaufbau, die Befunde 6–9 beim ersten echten
Redaktions-Durchlauf und 10–11 beim Ausbau der Editor-Config (Details:
`editor-puck-payload/FEHLERANALYSE.md`).

| # | Befund | Konsequenz |
|---|---|---|
| 1 | `@measured/puck` → **`@puckeditor/core`** (0.23.0) | Paketname in `technical-spec.md` korrigieren |
| 2 | Plugin-generiertes `slug` ist **global** `unique` → Multisite unmöglich | `autoGenerateCollection: false` + eigene `Pages.ts` mit Index `(tenant, slug)` — **Pflicht für T-030** |
| 3 | Eigene Collection heißt: **`versions: { drafts: true }` selbst setzen**, sonst fehlt `_status` (`QueryError: path cannot be queried: _status`) | Beim Wechsel `autoGenerateCollection: true → false` mitnehmen |
| 4 | `PageRenderer` **ohne `config={puckConfig}`** rendert stillschweigend einen leeren Rahmen (nur `<main>`, keine Blöcke) | Editor **und** Renderer müssen dieselbe Quelle `@/puck/config` nutzen |
| 5 | Vorschau-iframe lädt **kein** CSS automatisch → `editorStylesheets` + Tailwind-CLI-Build nötig | Build-Schritt `build:puck-css` in T-030 einplanen |
| **6** | `autoGenerateCollection: false` verliert **auch den Editor-Button** (`admin.components.edit`) — Route existiert, aber kein Link dorthin | `generatePuckEditField('pages', { buttonLabel: 'Visual Editor öffnen' })` explizit einhängen |
| **7** | Layout-`value` **muss** exakt dem Datenwert entsprechen. Ein `'fullwidth'` neben `'full-width'` lässt `getLayout()` auf `defaultLayout` (max-width 1200px) zurückfallen — die Seite bricht **still** um | Feld-Optionen **und** Renderer aus **einer** Quelle speisen |
| **8** | Layouts in `config.ts` definiert ⇒ `Pages.ts` zieht `widgets.tsx → …/config/editor → richtext-menu.css` nach. Der **tsx-Loader der Payload-CLI kann `.css` nicht laden** → `generate:importmap`, `migrate:create`, `migrate` blockiert | Layouts in **abhängigkeitsfreies** Modul (`src/puck/layouts.ts`, nur `.../layouts`) auslagern |
| **9** | Ein **abgebrochener Seed** hinterlässt korrupte `_pages_v`-Zeilen (fremder Mandant in `version_tenant_id`) → Index-Kollision bei **jedem** `update()` | Seed muss aus leerem Zustand laufen; CI-Prüf-Query: `SELECT count(*) FROM _pages_v v JOIN pages p ON p.id=v.parent_id WHERE v.version_tenant_id <> p.tenant_id` → **0** |
| **10** | **`editorConfig` ist ein `'use client'`-Modul.** Im Server-Graphen wird es zu einer Client-Referenz — und weil es ein *Objekt* ist, zu einem **leeren Objekt** (`Object.keys(...) → []`). `mergeConfigs({ base: editorConfig })` baute damit eine Config **nur mit unseren 11 Widgets** → der Editor bot `Accordion`, `Button`, `Card` an, der Renderer kannte sie nicht und **übersprang sie stillschweigend** | Editor und Renderer brauchen **zwei** Configs aus **einer** Definition: `editor-config.ts` (Basis `editorConfig`, client) und `config.ts` (Basis `baseConfig`, server-sicher) — beide aus `shared.ts` |
| **11** | **Tailwind-`@source`-Pfade werden relativ zur CSS-Datei aufgelöst.** Die alten Pfade zeigten ins Leere → **sämtliche** Plugin-Klassen fehlten im CSS (Baustein rendert, sieht aber kaputt aus). Zusätzlich fehlten die shadcn-Theme-Tokens (`bg-card`, `border-border`, `text-foreground`) | Pfade korrigieren (`../../../node_modules/…`) + `@theme`-Block mit den fünf Tokens anlegen. Drei Tailwind-Stolperfallen: Klammer-Muster `.{ts,tsx}`, rekursiver Glob auf dem Plugin-Verzeichnis, und At-Anweisungen **in CSS-Kommentaren** |

**Zusatz-Erkenntnis zu Befund 7:** `pageLayout` existiert **zweimal** — als
DB-Spalte `pages.page_layout` (Admin/Listen) und als
`puckData.root.props.pageLayout` (Renderer). Wird nur die puckData geschrieben,
steht die Spalte auf `default` und überschreibt beim nächsten Admin-Speichern
die Absicht. Beide Orte müssen identisch gesetzt werden.

**Zusatz-Erkenntnis zu Befund 5:** Der Plugin-Default `fullWidthLayout` nutzt die
Tailwind-Klasse `w-full`, die im Public-CSS-Bundle **nicht** existiert. Ein
„full-width"-Layout braucht deshalb eigene CSS-Regeln, nicht nur den
Plugin-Default. (Der `maxWidth` selbst wird als Inline-Style gesetzt und greift
zuverlässig.)

**Regressionsschutz gegen Befund 10:** `src/puck/config-guard.ts` (client) und
`src/puck/unknown-guard.ts` (server) melden laut, sobald Editor und Renderer
unterschiedliche Bausteine kennen. Ohne diese Wächter wäre derselbe Fehler
wieder still passiert.

### Nachbau von apvn.de — Widget-Satz (11 Bausteine)

`src/puck/widgets.tsx`, gruppiert in **Kopf & Navigation / Inhalts-Bausteine / Dynamische Elemente**:

`HeaderBar` (Servicezeile + Logo + Nav mit Untermenüs), `HeroSlider`, `QuickLinks`
(„Mit einem Klick zum Ziel"), `TeaserGrid` (News/Formulare/Kiosk), `TextBlock`,
`ImageBlock`, `ButtonRow`, `Tabs`, `AccordionFaq`, `DropdownNav`, `CookieBanner`.

Alle Interaktionen **ohne Client-JS** (FR-402/AC-3): CSS `:hover`/`:focus-within`
für Untermenüs, `<details>` für Accordion und Dropdown, unsichtbare Checkbox +
`:checked ~` für den Cookie-Banner.

---

## Ports & Isolation — nichts berührt das Scaffold

| Ressource | Scaffold (T-001) | P1 (Blocks) | V1 | V2 | V3 |
|---|---|---|---|---|---|
| App | 3000 | 3100 | **3201** | **3202** | **3203** |
| Postgres | 5432 | 5433 | **5434** | **5435** | **5436** |
| Container | `payloadpuck-postgres` | `payloadpuck-blocks-p1` | eigen | eigen | eigen |

Jeder Prototyp hat **eigenen Container-Namen, eigenes Volume, eigenen Port**.
Keine Datenvermischung, keine Kollision.

> **Diese Ordner sind in `../.gitignore` aufgenommen.** Referenz, nicht Produkt.
