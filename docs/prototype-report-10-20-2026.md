# Prototyp-Implementierung — Bericht

**Datum:** 20.10.2026 · **Basis:** `task-plan.md` (Slice T-001 … T-034) · **Ort:** `prototype/`

## 1. Ergebnis in einem Satz

Der Walking Skeleton läuft (`npm run seed && npm run dev`) und belegt die drei kritischen Annahmen:
Mandanten-Isolation greift serverseitig, Puck liefert klickbasiertes Editing mit gemessener
Speicher-Bestätigung, und Publish ist atomar **inklusive nachgewiesenem Rollback**.

## 2. Umfang

| Task | Erfüllt | Abweichung |
|---|---|---|
| T-001 Repo/Build | teilweise | Build + Start grün, **keine CI** (bewusst, Spike) |
| T-003 Schema | teilweise | SQLite statt Postgres, Collections statt Migrationen |
| T-004 Isolation | ja | Access-`Where` **und** expliziter Guard + 404-Konvention |
| T-010 Login | teilweise | Session-Cookie `HttpOnly/SameSite`, **keine** Passwortpolitik, kein CSRF |
| T-020 Seiten-CRUD | ja | Pfadregeln + Duplikat-409 |
| T-021 Draft/Autosave | ja | `draftRev` + 409, 1,5 s Debounce, 60 s Intervall |
| T-022 Publish | ja | Transaktion + PublishEvent + Rollback |
| T-025 Registry | ja | 5 Widgets, Tiefe ≤ 3 serverseitig |
| T-030 Renderer | ja | eine Registry für Editor und Public |
| T-031 In-Place-Editing | ja | Puck-Canvas, Statusanzeige mit ms |
| T-034 Editor-Shell | teilweise | Statusleiste, Entwurfs-Badge, deutsche Labels; keine History-UI |

**Nicht im Slice:** T-023, T-024, T-040/041, T-014, T-011, T-050, T-060, Lasttest.

## 3. Nachweise (ausgeführt, nicht behauptet)

| Kriterium | Ergebnis |
|---|---|
| Cross-Tenant-Zugriff (API) | 404 |
| Anonymer API-Zugriff | 401 |
| Editor fremder Mandant / anonym | 404 / 404 |
| Draft-Speichern | 200, Rev+1 |
| Konflikt (alte Rev) | 409 |
| Verschachtelungstiefe 4 | 400 + deutsche Meldung |
| Publish | 200, Version 101 |
| PublishEvent | 1 Datensatz, version 101, actor gesetzt |
| **Rollback** (Fehler im 2. Statement) | publishedRev unverändert, kein Event |
| Draft öffentlich sichtbar | nein |
| Nie veröffentlichte Seite öffentlich | 404 |

## 4. Vier Befunde mit Architektur-Relevanz

| # | Befund | Risiko ohne Test | Konsequenz |
|---|---|---|---|
| B-1 | SQLite-Adapter: ohne `transactionOptions` ist `beginTransaction()` ein **Stub** (`null`) | Publish wäre still nicht atomar | AC in T-022: Transaktion aktiv nachweisen |
| B-2 | Local API braucht `req.transactionID`, nicht `req.transaction` | Zweite, unabhängige Transaktion → Event und Pointer driften | Tech-Spec §5/§9 präzisieren (erledigt) |
| B-3 | Numerische IDs (SQLite) vs. Strings aus URL/FormData | Relationships schlagen fehl; bei UUID erst spät sichtbar | Repository-Layer: ID-Typen normalisieren |
| B-4 | `busy_timeout` gilt nur für die Connect-Verbindung | Parallele Writes → sofortiges `SQLITE_BUSY` | Bei SQLite: WAL + Timeout + Retry; Postgres: Lock-Timeout statt Retry |

## 5. Actionable Folgearbeiten

| # | Maßnahme | Status |
|---|---|---|
| 1 | **T-022:** Akzeptanzkriterium „Fehler im zweiten Statement → Pointer unverändert, kein Event" + Pflicht, das Transaktions-Handle explizit durchzureichen | ✅ erledigt (20.10.2026, `task-plan.md`) |
| 2 | **Tech-Spec §9 (Error Handling):** zwei Regeln ergänzt — „Transaction not active → fail closed, kein Partial Write" und „Lock-Konflikt → 409/503, nie stiller Teil-Commit" | ✅ erledigt (20.10.2026, `technical-spec.md`) |
| 3 | **Tech-Spec §5.1:** Identity-&-Type-Contract (D-1) — IDs als `string` im API-Vertrag, Normalisierung an **einer** Grenze | ✅ erledigt (20.10.2026, `technical-spec.md`) |
| 4 | **PRD v2:** Personas auf 5-Spalten-Tabelle, Entscheider als 4. Persona, DPO → Stakeholder | ✅ erledigt (20.10.2026, `prd.md`) |
| 5 | **T-010 nachziehen:** Passwortpolitik, CSRF-Token, Rate-Limit — im Prototyp bewusst offen | ⬜ offen |
| 6 | **T-065 (Messung):** Die ms-Anzeige ist eine Vorstufe; echtes p95 braucht Browser-Instrumentierung, nicht Server-Timing | ⬜ offen |
| 7 | **Entscheidung:** Prototyp-Code nach Go/No-Go archivieren und T-001 frisch starten (empfohlen), statt ihn zum Produktfundament zu erklären | ⬜ offen |

## 6. Offene Punkte

- Annex-A-Paritätscheckliste (OQ-TS-2) ist weiterhin die größte inhaltliche Unbekannte — der Prototyp sagt nichts über Redaktions-Workflows, nur über Technik.
- Puck Undo/Redo-Limit 20 (FR-205) wurde **nicht** verifiziert, nur die Existenz der History-Funktion.
- Barrierefreiheit (NFR-302) ist im Prototyp nicht geprüft.
