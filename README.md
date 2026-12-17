# PayloadPuck

Mandantenfähige Website-Plattform für Versorgungswerke — Produktions-Scaffold (T-001).
Next.js 16 + Payload CMS 3 + PostgreSQL 16, ein Deployable, Module unter `src/modules/*`.
Der Ordner `prototype/` ist **Archiv/Referenz** und wird nicht importiert.

> **Prototypen (Referenz, nicht Produkt):**
> `prototype/` — Puck-Editor + Isolation (SQLite) · `payload-blocks-prototype/` — Payloads
> `type: 'blocks'`-Editor-UI (Postgres auf Port 5433, App auf 3100). Beide sind Wegwerf-Artefakte.

## Start (≤ 10 Zeilen)

```bash
docker compose up -d          # Postgres 16 auf 127.0.0.1:5432
cp .env.example .env          # PAYLOAD_SECRET setzen
npm ci
npm run db:migrate            # Schema aus Migrationen, kein push
npm run seed                  # zwei Tenants + Entwickler dev@payloadpuck.local
npm run dev                   # http://localhost:3000 · Admin: /admin · Health: /api/health
```

Dev-Login: `dev@payloadpuck.local` / `ChangeMe-Dev-2026!` (nur lokal, nie produktiv).

## Voraussetzungen

- Node.js ≥ 20.18.1 (getestet mit 26.x)
- Docker (Docker Desktop) für PostgreSQL 16
- npm (Lockfile ist committet)

## Befehle

| Befehl | Zweck |
|---|---|
| `npm run dev` | Next.js Dev-Server (Port 3000), Webpack + Polling (UNC-sicher) |
| `npm run dev:turbo` | Dev-Server mit Turbopack (nur lokales Laufwerk) |
| `npm run build` / `npm start` | Produktionsbuild (Webpack) / Start |
| `npm run build:turbo` | Produktionsbuild mit Turbopack (nur lokales Laufwerk) |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint (Flat Config, Next 16) |
| `npm test` | Unit-Tests (ohne DB) |
| `npm run test:integration` | Isolationstest gegen echtes Postgres |
| `npm run verify` | typecheck + lint + unit + build |
| `npm run db:migrate` | Migrationen anwenden |
| `npm run db:migrate:status` | Migrationsstatus |
| `npm run db:migrate:create` | Neue Migration aus Schemaänderung erzeugen |
| `npm run db:reset` | DB leeren und Migrationen neu anwenden (**löscht Daten**) |
| `npm run seed` | Idempotenter Dev-Seed |
| `npm run generate:types` | `src/payload-types.ts` neu erzeugen |
| `npm run generate:importmap` | Payload ImportMap neu erzeugen |

## Migrations-Workflow

1. Collection in `src/collections/*` ändern.
2. `npm run db:migrate:create` → neue Datei in `src/migrations/`.
3. Migration prüfen und committen.
4. `npm run db:migrate` anwenden. **Kein `push`** — der Adapter läuft mit `push: false`.

`npm run test:integration` setzt eine laufende, migrierte DB voraus.

## Health

`GET /api/health` prüft die DB mit einer echten Query:

- `200` → `{ "status": "ok", "checks": { "database": "ok" } }`
- `503` → `{ "status": "error", "checks": { "database": "unavailable" } }`

Jede Antwort trägt `X-Correlation-Id` und `Cache-Control: no-store`.

## Tenant-Guard (`src/modules/tenant-guard`)

Das erste echte Modul — die Sicherheitsgrenze für alle mandantenbezogenen Daten.

| Baustein | Aufgabe |
|---|---|
| `context.ts` | Leitet den Tenant **nur** aus `req.user` ab, normalisiert IDs an einer Grenze (§5.1). Kein Tenant im Kontext → kein Scope. |
| `access.ts` | Payload-Access: Lesezugriffe bekommen `{ tenant: { equals: … } }`; fremde Tenants liefern **leer, nicht 403**. Schreibzugriffe sind tenant-gefiltert. |
| `hooks.ts` | `beforeChange` erzwingt den Tenant aus der Session — ein `tenant` im Request-Body wird ignoriert; ein bestehendes fremdes Dokument wird abgelehnt. |
| `repository.ts` | Einziger sanktionierter Datenpfad: Context ist Pflicht, Tenant-Filter wird immer angehängt. Fehlender Context → Fail-closed-Fehler. |
| `errors.ts` | Fremder Tenant → **404** (kein Existenz-Leak), fehlende Session → 401. |

Beweis statt Behauptung: `tests/integration/tenant-isolation.test.ts` prüft gegen echtes
Postgres, dass beide Tenants in derselben Tabelle liegen, der Guard aber nur eigene Zeilen
liefert, fremde IDs leer bleiben und ein Cross-Tenant-Update abgelehnt wird.

## Projektstruktur

```
src/
  app/(payload)/        Payload Admin + REST (/api)
  app/(frontend)/       öffentliche Platzhalter-Seite
  collections/          Users, Tenants, Pages
  endpoints/health.ts   /api/health
  migrations/           generierte SQL-Migrationen
  modules/tenant-guard/ Isolation (Access, Hook, Repository, Fehler)
  payload.config.ts
tests/
  unit/                 reine Logik ohne DB
  integration/          Postgres + Payload Local API
```

## Bewusst noch nicht enthalten

Editor (T-030+), Publish (T-022), Media (T-040), Auth-Feinschliff (T-010), MFA (T-011),
CDN (T-050), Terraform (T-002). CI ist laut Projektentscheidung **noch nicht** verdrahtet —
`npm run verify` bündelt die fünf Gates lokal und ist der spätere CI-Einstiegspunkt.

## Troubleshooting

- **`ECONNREFUSED 127.0.0.1:5432`** → `docker compose up -d`, dann `docker compose ps` (healthy abwarten).
- **`PAYLOAD_SECRET is not set`** → `.env` fehlt; `cp .env.example .env`.
- **`relation … does not exist`** → `npm run db:migrate`.
- **Port 3000 belegt** → `npx next dev -p 3001`.

### Auf einem UNC-/Netzwerkpfad (`\\server\share\…`)

Liegt das Projekt auf einem Netzwerk-Share statt auf einem lokalen Laufwerk, brechen zwei
Dinge — **beide sind Umgebungs-, nicht Code-Fehler**:

| Symptom | Ursache | Umgang |
|---|---|---|
| `failed to create junction point … Zugriff verweigert (os error 5)`, Build panict | Turbopack kann auf UNC keine Junction-Points anlegen | `npm run dev` / `npm run build` nutzen bereits **`--webpack`** (Webpack statt Turbopack). Turbopack weiterhin verfügbar via `npm run dev:turbo` / `npm run build:turbo` — nur auf lokalem Laufwerk. |
| Endlos `Watchpack Error (watcher): Error: UNKNOWN: unknown error, watch` | Der native Datei-Watcher scheitert auf UNC | `next.config.mjs` erkennt den UNC-Pfad und schaltet automatisch **Polling** (`watchOptions.poll`) ein. Kein manuelles `WATCHPACK_POLLING` nötig. |

Auf einem lokalen Laufwerk (z. B. `C:\…`) tritt beides nicht auf; die Erkennung ist dann ein No-Op.
Erzwingen lässt sich der Netzwerkmodus über `PAYLOADPUCK_UNC=1`.
