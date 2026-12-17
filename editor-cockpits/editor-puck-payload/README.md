# V3 — Puck als visueller Editor + Payload als Multisite-CMS

**Die Zielarchitektur.** Dieses Cockpit zeigt den kompletten Weg, den dein
Produkt gehen soll: ein **Redakteur gestaltet eine Website visuell mit Puck**,
während **Payload** die Inhalte mehrerer Versorgungswerke verwaltet.

Die Demo-Seite ist **nach `https://www.apvn.de/` nachgebaut** — mit den echten
Bausteinen dieser Seite: Servicezeile mit Telefonnummer, Hauptnavigation mit
Untermenüs, Key-Visual, „Mit einem Klick zum Ziel"-Linklisten, Teaser-Kacheln
(News / Formulare / Kiosk), Tabs, Accordion, Button-Gruppe und Cookie-Banner.

---

## Start

```bash
docker compose up -d          # eigene Postgres auf 5436
npm install
npm run db:migrate            # Schema aus Migrationen aufbauen
npm run seed                  # 2 Mandanten + 2 Startseiten + 2 Benutzer
npm run dev                   # http://localhost:3203
```

Danach:

| Ziel | URL |
|---|---|
| Erste Seite (AVN) | http://localhost:3203/avn/ |
| Zweite Seite (Nord) | http://localhost:3203/apotheker-nord/ |
| Admin (Payload) | http://localhost:3203/admin |
| Puck-Editor | Admin → Inhalte → Seiten → öffnen → **„Visual Editor öffnen"** |

**Zugänge**

| Rolle | E-Mail | Passwort | Darf |
|---|---|---|---|
| Entwickler | `admin@versorgungswerk.local` | `CockpitTest-2026!` | alles, alle Werke |
| Redakteur | `redakteur@avn.local` | `CockpitTest-2026!` | nur Werk **AVN** |

---

## Was du testen sollst — und was es beweist

### 1. Der Editor (die Kernfrage)

Öffne **Admin → Seiten → „Startseite …" → „Visual Editor öffnen"**.

| Beobachtung | Bedeutung |
|---|---|
| Links: Widget-Palette, gruppiert in **Kopf & Navigation / Inhalts-Bausteine / Dynamische Elemente** | Nicht 15 zufällige Komponenten, sondern die Struktur eurer Website |
| Mitte: **die Seite selbst**, angeklickt und direkt bearbeitet | Das ist **FR-301** — „click on any text block rendered on the page" |
| Rechts: Felder **des angeklickten Elements** | Feld und Darstellung liegen zusammen (anders als P1, siehe unten) |
| Ziehen → blaue Einfüge-Marker | Drag & Drop |
| Kopfzeile: Vorschau, Undo/Redo, Viewport-Umschalter, Speichern/Publizieren | Alles, was ein Redakteur braucht, an einer Stelle |

**Der Vergleich, auf den es ankommt:** Klicke ein Element auf der Seite an. Du
bearbeitest **die Seite** — kein Formular auf einer anderen Seite. Genau das
kann der native Payload-Blocks-Editor (`../payload-blocks-prototype/` bzw. V2)
nicht.

### 2. Multisite (die zweite Kernfrage)

| Schritt | Was passiert |
|---|---|
| Öffne `/avn/` und `/apotheker-nord/` | **Zwei völlig verschiedene Websites** aus EINER Payload-Instanz |
| Beide haben den Pfad `/` als Startseite | Beweist den zusammengesetzten Index (tenant, slug) |
| Melde dich als **Redakteur** (`redakteur@avn.local`) an | Der Redakteur gehört zu AVN |
| Admin → Seiten | Er sieht **nur** AVN-Seiten (die Nord-Seite ist unsichtbar) |
| Melde dich als **Entwickler** an | Er sieht beide |
| Auf der Public-Seite `/apotheker-nord/` als anonymer Nutzer | Funktioniert (Lesen ist offen) |

### 3. Dynamische Elemente ohne Client-JavaScript

Die Anforderung **FR-402/AC-3** reserviert Client-JavaScript für den Editor; die
ausgelieferte Seite bleibt serverseitig. Deshalb:

| Element | Wie es ohne JS funktioniert |
|---|---|
| Header-Untermenü | `:hover` / `:focus-within` (CSS) |
| Accordion (FAQ) | natives `<details>` / `<summary>` |
| Dropdown-Liste | natives `<details>` |
| Cookie-Banner wegklicken | unsichtbare Checkbox + `:checked ~ .bar` (CSS) |
| Tabs | echte Links (`<a>`) — Navigations-Tabs, kein Panel (finding A-01) |

Öffne **„Seitenquelltext anzeigen"** auf `/avn/` — du siehst Inhalte in `<a>`,
`<details>`, `<select>`, keinerlei eigenen Interaktions-JavaScript.

---

## Der Widget-Satz (11 Bausteine, nach apvn.de modelliert)

| Widget | Typ | Entspricht auf apvn.de |
|---|---|---|
| `HeaderBar` | Kopf | Servicezeile + Logo + Hauptnavigation mit Untermenüs |
| `HeroSlider` | statisch | Key-Visual „Mit einem Klick zum Ziel" |
| `QuickLinks` | statisch | Linkliste guter Direkteinstiege |
| `TeaserGrid` | statisch | Kacheln News / Formulare / Kiosk |
| `TextBlock` | statisch | Abschnitt „Ihre Versorgung" |
| `ImageBlock` | statisch | Einzelbild mit Unterschrift |
| `ButtonRow` | interaktiv | „persönliche Beratung" / „online Rentenberechnung" |
| `Tabs` | dynamisch | Reiterleiste (Navigations-Tabs) |
| `AccordionFaq` | dynamisch | aufklappbare Fragen |
| `DropdownNav` | dynamisch | Aufklapp-Liste „Mitglied – Themen" |
| `CookieBanner` | dynamisch | Einwilligungsleiste |

Zusätzlich stehen die **vom Plugin mitgelieferten** Bausteine bereit (Layout,
Container, Spalten, Grid, Überschrift, Text, Bild, CTA, Karte, Trennlinie) —
sie erscheinen in eigenen Kategorien. Ein Redakteur kann also frei kombinieren.

---

## Die fünf nicht-offensichtlichen Erkenntnisse

Diese fünf Punkte sind der eigentliche Wert des Prototyps — jede:r hätte sie
erst beim Bauen der echten Lösung entdeckt, mitten im Projekt.

### 1. `@measured/puck` heißt jetzt `@puckeditor/core`

Puck hat das Paket umbenannt. Das alte Paket ist deprecated und bekommt keine
Features mehr. Die Plugin-Abhängigkeit verlangt `@puckeditor/core >= 0.23.0`.
→ **Die technische Spezifikation muss den Paketnamen korrigieren.**

### 2. Das Plugin macht `slug` GLOBAL eindeutig — Multisite bricht daran

Wenn `createPuckPlugin` die `pages`-Collection selbst erzeugt, ist `slug` ein
global eindeutiges Feld. Dann kann **nur ein einziges** Versorgungswerk eine
Startseite unter `/` haben — für 20 Werke (FR-101) unbrauchbar.

**Lösung in diesem Cockpit:** `autoGenerateCollection: false`, die Collection
selbst definieren (`src/collections/Pages.ts`), alle Puck-Felder über
`getPuckFields()` behalten und **einen zusammengesetzten Index
`(tenant, slug)`** setzen. Damit ist der Pfad eindeutig *innerhalb* eines Werks
— genau richtig.

→ **Das ist Pflicht für T-030: eine eigene Pages-Collection, keine generierte.**

### 3. Der Editor zeigt ohne Stylesheet eine nackte Seite

Puck rendert die Vorschau in einem iframe. Das Plugin lädt **kein** CSS
automatisch (`editorStylesheets` steht absichtlich leer, um einen Dev/Prod-
Unterschied zu vermeiden). Ohne Stylesheet sieht der Redakteur eine ungestylte
Seite — der klassische „der Editor zeigt nicht, was ich bekomme"-Fehler.

**Lösung:** `npm run build:puck-css` (Tailwind-CLI) erzeugt
`public/puck-editor-styles.css`, und `editorStylesheets: ['/puck-editor-styles.css']`
hängt sie ins iframe.

→ **Das ist ein Build-Schritt, kein Plugin-Feature. In T-030 einplanen.**

### 4. `'use client'` kann ein Objekt in ein leeres Objekt verwandeln

Das war der schwerwiegendste Fund — und der, der die Aussage dieses Cockpits
überhaupt erst belastbar macht.

Das Plugin liefert **zwei** Konfigurationsbasen mit identischem Komponenten-Set:

| Modul | Export | Implementierung | Wofür |
|---|---|---|---|
| `config/editor` | `editorConfig` | `Accordion.js` (Client, mit `fields`) | Editor |
| `config` | `baseConfig` | `Accordion.server.js` (server-sicher, nur `render`) | Renderer |

`config/editor.js` beginnt mit `'use client'`. In Next.js bekommt ein
`'use client'`-Modul im **Server**-Modul-Graphen nicht seine echten Exporte,
sondern **Client-Referenzen**. `editorConfig` ist aber ein *Objekt* — und eine
Client-Referenz auf ein Objekt ist im Server-Kontext **leer**:

```js
Object.keys(editorConfig)  →  []           // gemessen
editorConfig.components    →  undefined
```

Damit war `mergeConfigs({ base: editorConfig })` ein Merge auf **leerer Basis**.
Der Renderer kannte **nur unsere 11 Widgets** — der Editor bot zusätzlich
`Accordion`, `Button`, `Card`, `Divider`, `Container`, `Section` an. Und Puck
**überspringt unbekannte Komponententypen stillschweigend**: kein Fehler, keine
Warnung, der Block steht weiter in `puckData` und erscheint nie auf der Seite.

Das ist der Worst Case für eine Redaktion: Der Redakteur arbeitet, speichert,
publiziert — und der Inhalt ist weg. Es sieht aus wie ein Systemfehler, aber
die Daten sind da.

**Lösung:** Zwei Configs, **eine** Definition.

```
src/puck/shared.ts         Widgets + Kategorien + exclude  ← die EINE Wahrheit
src/puck/config.ts         base: baseConfig    (server)  → PageRenderer
src/puck/editor-config.ts  base: editorConfig  (client)  → PuckEditor
```

Die getrennten Dateien sind **zwingend** — eine Datei, die beide Basen importiert,
bekommt im Server-Graphen wieder die leere Client-Referenz.

**Und zwei Wächter**, damit das nie wieder still passiert:

| Datei | Wo | Wirkung |
|---|---|---|
| `src/puck/config-guard.ts` | Admin (client) | meldet, wenn Editor und Renderer verschiedene Bausteine kennen |
| `src/puck/unknown-guard.ts` | Public (server) | meldet unbekannte Bausteine **bevor** sie verschwinden |

→ **In T-030 zwingend übernehmen. Ohne die Wächter ist der Fehler nur延迟
sichtbar.**

### 5. Tailwind löst `@source` **datei-relativ** auf — und liest Anweisungen in Kommentaren

Zwei Fehler, die dasselbe Symptom erzeugten (Plugin-Bausteine rendern, sehen aber
kaputt aus):

1. Die `@source`-Pfade in `globals.css` zeigten ins Leere. Sie werden **relativ
   zur CSS-Datei** aufgelöst — aus `src/app/(frontend)/` braucht es
   `../../../node_modules/…`, nicht `../../node_modules/…`.
2. Die Plugin-Bausteine benutzen shadcn-Theme-Namen (`bg-card`, `border-border`,
   `text-foreground`). Das sind **keine** Tailwind-Standardklassen, sondern
   Verweise auf CSS-Variablen, die ein Tailwind-v4-Projekt nicht automatisch
   bekommt. Ohne einen `@theme`-Block entstehen dafür **keine** CSS-Regeln.

Dazu drei Tailwind-Stolperfallen, alle empirisch belegt:

| # | Auslöser | Symptom |
|---|---|---|
| a | Klammer-Muster `.{ts,tsx}` | `Error: Invalid declaration: 'ts,tsx'` |
| b | Rekursiver Datei-Glob auf dem Plugin-Verzeichnis | **keine** Plugin-Klassen (7.603 B statt 28.348 B) |
| c | At-Anweisung in einem **CSS-Kommentar** | `Error: Invalid declaration: 'ts,tsx'` |

Punkt (c) ist besonders gemein: ein Kommentar, der die Fehlerursache
*dokumentiert*, löst den Fehler *selbst* aus. Die Kommentare in `globals.css`
formulieren die Anweisungen deshalb nur in Worten.

---

## Der Feldpfad-Unterschied zu P1 — warum das wichtig ist

| | P1 / V2 (Payload Blocks) | V3 (Puck + Payload) |
|---|---|---|
| Widget definiert in | `blocks.ts` (nur Felder) | `widgets.tsx` (`render` **und** `fields`) |
| Darstellung in | zweite Datei `page.tsx` | **derselben** Datei |
| Redakteur sieht | Formular | die Seite |
| Bei 9 Widgets | zwei Stellen, die auseinanderdriften | eine Wahrheit |
| Erfüllt FR-301? | ❌ | ✅ |

---

## Technische Notizen

| Punkt | Wert |
|---|---|
| Puck-Paket | `@puckeditor/core` **0.23.0** (nicht mehr `@measured/puck`) |
| Plugin | `@delmaredigital/payload-puck` 0.9.6 (MIT, verlangt Payload ≥ 3.69) |
| Payload | 3.91.0 |
| App-Port | **3203** |
| Postgres-Port | **5436** |
| Container | `cockpit-v3-puckpayload-postgres` |
| Editor-Ansicht | `/admin/puck-editor/pages/:id` (vom Plugin registriert) |
| Widget-Datei | `src/puck/widgets.tsx` (11 Domänen-Bausteine) |
| Konfiguration | `src/puck/shared.ts` (eine Definition) → `config.ts` (server) + `editor-config.ts` (client) |
| Layouts | `src/puck/layouts.ts` (abhängigkeitsfrei, von der Payload-CLI ladbar) |
| Wächter | `src/puck/config-guard.ts` (client) + `src/puck/unknown-guard.ts` (server) |
| Multisite | `src/collections/Pages.ts` + `src/collections/Tenants.ts` |
| `push: false` | Schema nur über Migrationen |
| Tests | `npm test` (vitest 5.0.5) — 7 Tests, u. a. für den Unknown-Guard |
| Fehleranalyse | `FEHLERANALYSE.md` — 4 behobene Fehler mit Belegen |

### Bewusste Auslassungen (wie in V1)

| Fehlt | Warum |
|---|---|
| Medienerfassung in Puck | `upload`-Relationship in V2 (Payload-native) bewundernswert gelöst; in Puck als URL-Feld demonstriert, um die Editor-Frage nicht zu verwischen |
| Draft/Publish-Workflow-Feinschliff | FR-401…FR-406, T-021/T-022 |
| Feingranulare Mandanten-Isolation je Feld | Hier über Access-Control + Index gezeigt; die harte Trennung ist T-010 |

---

## Ports & Isolation

| Ressource | Scaffold (T-001) | P1 | V1 | V2 | **V3** |
|---|---|---|---|---|---|
| App | 3000 | 3100 | 3201 | 3202 | **3203** |
| Postgres | 5432 | 5433 | 5434 | 5435 | **5436** |
| Container | `payloadpuck-postgres` | `payloadpuck-blocks-p1` | `cockpit-v1-puck-postgres` | `cockpit-v2-payload-postgres` | `cockpit-v3-puckpayload-postgres` |

---

## Verdict

**Puck + Payload ist der einzig gangbare Weg für eine Scrivito-ähnliche
Redakteurs-Erfahrung — und die Multisite-Frage kostet eine echte
Architekturentscheidung (Punkt 2 oben), die man sonst erst spät entdeckt.**

Die drei Cockpits bilden die Entscheidungskette ab:

1. **V1** hat gezeigt: der Editor-Paradigmen-Wechsel ist möglich.
2. **V2** hat gezeigt: das Formular ist nicht zu retten — es ist grundsätzlich
   ein anderes Konzept.
3. **V3** hat gezeigt: die Kombination *funktioniert*, bis auf drei
   konkrete, benannte Integrationspunkte — alle drei lösbar.

**Bewertungsbogen ausfüllen →** siehe [`../README.md`](../README.md). Die
entscheidende Frage: *„Bearbeiten ist mindestens so einfach wie in Scrivito"* (AC-14),
Mittelwert muss **≥ 4,0** sein.
