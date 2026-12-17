# V1 — Puck-Editor allein

**Frage, die dieses Cockpit beantwortet:**
> Ist **Puck** ohne jede Payload-Schicht für einen nicht-technischen Redakteur intuitiv genug?

**Antwort in einem Satz:** Puck ist der einzige Kandidat, der **FR-301** wirklich erfüllt —
der Redakteur klickt das Element **auf der Seite** und bearbeitet es dort.

---

## Start

```bash
docker compose up -d
npm install
npm run db:init
npm run seed
npm run dev
```

Dann: **http://localhost:3201** → leitet automatisch auf `/edit/startseite`.

**Kein Login** — dieses Cockpit ist absichtlich offen, damit du dich auf den Editor
konzentrieren kannst und nicht auf die Anmeldung.

---

## Was du testen sollst

| Schritt | Was du beobachten sollst |
|---|---|
| Linker Bereich | „Elemente hinzufügen" — gruppiert in **Statische** und **Dynamische Elemente** |
| **In den Text klicken** | Er wird **an Ort und Stelle** editierbar. Rechts öffnet sich das Feld-Panel. |
| Überschrift anklicken | Feld-Panel rechts; Ebene (H2/H3) umschaltbar |
| Ein Element **ziehen** | Blaue Einfüge-Marker erscheinen — Element landet an der Ziellinie |
| Rechts **„Umbenennen/Anhängen/Entfernen"** | Struktur-Aktionen |
| Ein Element löschen | Papierkorb-Symbol beim Auswählen |
| Undo/Redo | Im Kopfbereich — probier 5 Änderungen und mach sie rückgängig |
| Tabs-Element | Reiterleiste (A-01-Fall: Navigation, kein Panel) |
| Accordion anklicken | Klappt auf/zu — **ohne Client-JS-Komplexität**, reines `<details>` |
| **„Publish"** klicken | Speichert nach Postgres; Status oben rechts wechselt auf „✓ Gespeichert" |
| Neu laden | Deine Änderung ist noch da (echte Postgres-Persistenz) |

---

## Der entscheidende Blick

Öffne den Editor und achte auf **eine** Sache:

> **Sehe ich beim Bearbeiten die Seite — oder sehe ich ein Formular?**

Puck zeigt **die Seite**. Das ist der ganze Unterschied zu P1 (`../payload-blocks-prototype/`).

---

## Was dieses Cockpit bewusst nicht hat

| Fehlt | Warum |
|---|---|
| Payload / Multi-Tenancy | Nicht die Frage. → siehe **V3** (`../editor-puck-payload/`) |
| Login / Rollen | Ablenkung von der Editor-Bewertung |
| Medien-Bibliothek (echter Upload) | V1 nutzt URL-Felder. Echter Upload in V3. |
| Publish-Versionierung, Draft-Workflow | FR-401…FR-406, T-021/T-022 |

---

## Technische Notizen

| Punkt | Wert |
|---|---|
| Puck-Paket | **`@puckeditor/core` 0.23.0** — Puck hat `@measured/puck` umbenannt (das alte Paket ist deprecated) |
| Editor-CSS | `@puckeditor/core/puck.css` |
| Persistenz | Postgres 16 auf Port **5434**, Tabelle `pages.puck_data` (jsonb) |
| Block-Definition | `src/lib/puck-config.tsx` — `render` **und** `fields` an einem Ort |
| App-Port | **3201** |
| Container | `cockpit-v1-puck-postgres` |

**Warum `render` + `fields` zusammen wichtig sind:** Bei Payload-Blocks (P1) definierst du
die Felder in `blocks.ts` und die Darstellung *getrennt* in `page.tsx` — zwei Stellen, die
auseinanderdriften können. Puck zwingt beides in **eine** Definition. Bei 9 Widgets (T-051)
ist das der Unterschied zwischen wartbar und Chaos.
