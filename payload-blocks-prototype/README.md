# P1 — Payload Blocks Editor Prototype

**Zweck:** Zeigt, was Payloads **`type: 'blocks'`**-Feld ist — und was es **nicht** ist.
Wegwerf-Prototyp, **kein** Fundament. Vorbild: `../prototype/` (Risiko-Walking-Skeleton),
das aus demselben Grund archiviert und nicht importiert wurde (Entscheidung E-4).

**Die Frage, die dieser Prototyp beantwortet:**
> „Payload bietet bereits eine Editor-UI — was sieht der Redakteur darin?"

**Die Antwort, die du sehen wirst:**
Payload rendert aus dem Schema ein **Formular**. Für jeden Block (Hero, CTA, Gallery)
erscheinen **Felder** — nicht die gerenderte Komponente. Blöcke sind eine **sortierbare
Liste**, kein freies Layout. Das ist der Bruch zu Puck: Puck zeigt die **Seite selbst**,
klickbar (FR-301, In-Place-Editing).

---

## Start

```bash
# 1. Eigene Postgres-Instanz auf Port 5433 (fasst das Scaffold auf 5432 nicht an)
docker compose -f docker-compose.p1.yml up -d

# 2. Abhängigkeiten
npm install

# 3. Schema (Migrationspfad, kein push) + Seed
npm run db:migrate
npm run seed

# 4. Starten
npm run dev
```

Dann im Browser: **http://localhost:3100/admin**

**Login:** `redakteur@blocks.local` / `BlocksTest-2026!`

---

## Was du testen kannst

| Schritt | Was du siehst |
|---|---|
| Login im Admin | Payloads generierte UI |
| „Seiten" öffnen | Die geseedete Seite „Startseite" |
| Feld **„Inhaltsblöcke"** | „Block hinzufügen"-Button |
| Hero-Block hinzufügen | **Felder**: Überschrift, Untertitel, Button-Label, Button-Ziel |
| CTA-Block hinzufügen | **Felder**: Text, Telefonnummer, Button-Label |
| Gallery-Block hinzufügen | **Felder**: bis zu 5 Bilder (jeweils Upload + Alt-Text) |
| Blöcke umsortieren | Zieh-Griff links am Block, oder Pfeiltasten |
| Block aufklappen/zuklappen | Jeder Block ist ein aufklappbares Panel |
| Speichern | Persistiert in Postgres |

**Zusätzlich:** `/` (Port 3100) rendert die Blöcke **flach untereinander** — damit du den
Unterschied siehst: das Admin-Formular links, die gerenderte Liste rechts.

---

## Was dieser Prototyp bewusst **nicht** hat

| Fehlt | Warum |
|---|---|
| Puck-Editor / In-Place-Editing | Das ist Puck, nicht Payload — Puck wird in P3 integriert |
| Layout-Freiheit (Spalten, Verschachtelung) | Payloads Blocks-Feld ist eine **flache Liste**; FR-201 (Zwei-Spalten) ist damit nicht erreichbar |
| Publish/Draft-Workflow | FR-401…FR-406, T-021/T-022 |
| Multi-Tenancy / Isolation | Nicht die Frage dieses Prototyps |
| WCAG-Audit, CDN, MFA | Nicht die Frage dieses Prototyps |

---

## Ports & Isolation

| Ressource | Wert | Warum |
|---|---|---|
| App | **3100** | Scaffold nutzt 3000, Puck-Prototyp 3001 |
| Postgres | **5433** | Scaffold belegt 5432 |
| Container | `payloadpuck-blocks-p1` | eigener Name, vom Scaffold unterscheidbar |
| Volume | `payloadpuck_blocks_p1_pgdata` | eigener Volume, keine Datenvermischung |

> **Wichtig:** Dieser Ordner ist in `../.gitignore` aufgenommen. Er ist Referenz, nicht Produkt.
> `node_modules/`, `.next/` und die lokalen DB-Daten sind nicht versioniert.
