# PayloadPuck — Risiko-Prototyp (Walking Skeleton)

> **Zweck:** Beweist die zwei existenzbedrohenden Annahmen des Projekts **früh**:
> 1. Puck liefert In-Place-Editing mit akzeptabler Feedback-Latenz (FR-301/303 → ≤ 500 ms).
> 2. Payload + Datenzugriffsschicht erzwingen Mandanten-Isolation serverseitig (FR-103 / AC-6-Kern).
> 3. Publish ist **atomar** über Transaktion (FR-403) — inklusive Rollback-Nachweis.
>
> **Kein Teil-Produkt:** Kein MFA, kein Audit-UI, kein Trash-Purge, kein CDN, kein WCAG-Audit,
> kein Lasttest. Diese Aufgaben bleiben in Phase 1/6 des Task-Plans und sind absichtlich **nicht** hier.
> Der Code ist Referenz, kein Fundament — T-001 entscheidet, was davon übernommen wird.

## Was aus dem Task-Plan umgesetzt ist

| Task | Status | Wo (`src/…`) |
|---|---|---|
| **T-001** Repo/CI-Grundlage | ⚠️ Teilweise — Repo + Build grün, **keine CI** | `package.json`, `tsconfig.json` |
| **T-003** Schema/Migrationen | ⚠️ Anders — SQLite statt Postgres; Collections statt Migrationen | `collections.ts` |
| **T-004** Datenzugriff-Isolation | ✅ Access-`Where`-Scopes **+** explizite `canAccessTenant()`-Guards, 404-Konvention | `collections.ts`, `lib/tenant.ts` |
| **T-010** Login/Session | ⚠️ Ohne Passwortrichtlinie/Breach-Check/CSRF-Token | `app/api/login/route.ts` |
| **T-020** Seiten-CRUD | ✅ inkl. Pfadregeln (Präfix, reserviert, Duplikat 409) | `app/api/pages/route.ts` |
| **T-021** Draft/Auto-Save/Konflikt | ✅ `draftRev`-Optimistic-Locking → 409, Debounce 1,5 s + 60-s-Intervall | `components/Editor.tsx`, `app/api/pages/[id]/route.ts` |
| **T-022** Atomares Publish | ✅ DB-Transaktion (Pointer + PublishEvent), Rollback verifiziert | `app/api/pages/[id]/publish/route.ts`, `lib/transaction.ts` |
| **T-025** Widget-Registry | ✅ 5 Widgets inkl. Slot-Container; Tiefe ≤ 3 serverseitig | `lib/widgets.tsx`, `lib/draft.ts` |
| **T-030** Shared Renderer | ✅ ein `widgetRegistry` für Editor **und** Public-Route | `lib/widgets.tsx` |
| **T-031** In-Place-Editing | ✅ Puck-Canvas, Klick-Bearbeitung, Speicher-Bestätigung wird gemessen | `components/Editor.tsx` |
| **T-034** Editor-Shell | ⚠️ Kern: Statusleiste (dirty/saving/saved/error/conflict), Entwurfs-Badge, deutsches Dictionary | `components/Editor.tsx` |

**Bewusst nicht enthalten:** Trash (T-024), Versionshistorie (T-023), Media (T-040/041), Audit-UI (T-014),
MFA (T-011), CDN (T-050), AC-6-Suite (T-060), Undo/Redo-Limit 20 (Puck-eigen, nicht verifiziert).

## Starten

```bash
cd prototype
npm install
npm run seed         # 2 Tenants, 3 Accounts, je 1 Startseite
npm run dev          # http://localhost:3000
```

| Account | Rolle | Mandant |
|---|---|---|
| `redakteur-a@werk-a.local` / `Prototype!Passw0rd123` | Redakteur | Werk A |
| `redakteur-b@werk-b.local` / `Prototype!Passw0rd123` | Redakteur | Werk B |
| `entwickler@example.local` / `Prototype!Passw0rd123` | Entwickler | — (Plattform) |

Abläufe:
- **Bearbeiten:** `/admin` → anmelden → „Bearbeiten" → Text per Klick ändern → Statusleiste zeigt „Gespeichert" + ms.
- **Veröffentlichen:** „Veröffentlichen" (Statusleiste oder Puck-Header) → `POST /api/pages/{id}/publish`.
- **Öffentlich ansehen:** `/?tenant=werk-a` bzw. `/?tenant=werk-b` (Produktiv: Domain-Matching, T-050).
- **Isolation prüfen:** als `redakteur-a` die Seite von Werk B aufrufen (`/editor/2`) → **404, keine Daten**.

## Verifizierte Akzeptanz (Smoke-Test, `next start`, Port 3100)

| Kriterium | Test | Ergebnis |
|---|---|---|
| FR-103 / AC-6-Kern: Isolation | `GET /api/pages/2` als Werk-A-Redakteur | **404** ✅ |
| FR-103: kein anonymer Zugriff | `GET /api/pages/1` ohne Session | **401** ✅ |
| FR-103: Editor-Gate | `/editor/2` als Werk-A-Redakteur · `/editor/1` anonym | **404 / 404** ✅ |
| FR-103: Listen-Scope | `/admin` als Werk-A-Redakteur | nur Werk-A-Seite ✅ |
| FR-401: Draft-Speichern | `PATCH /api/pages/1` korrekte Rev | **200**, Rev+1 ✅ |
| OQ-TS-3: Konflikt | `PATCH` mit alter Rev | **409** ✅ |
| FR-202: Tiefe ≤ 3 | `PATCH` mit Verschachtelungstiefe 4 | **400** + deutsche Meldung ✅ |
| FR-403: atomarer Publish | `POST …/publish` | **200**, `{version:101}` ✅ |
| FR-406: PublishEvent | Local-API-Query | 1 Event, version 101, actor gesetzt ✅ |
| FR-403: Rollback | Update + absichtlich fehlschlagender Insert in einer TX | publishedRev **unverändert**, kein Event ✅ |
| BR-3: Draft nie öffentlich | Draft geändert, öffentliche Route geprüft | Draft-Text **0 Treffer**, alter Publish-Stand sichtbar ✅ |
| BR-3: nie veröffentlicht | Werk-B-Startseite öffentlich | **404** ✅ |
| Mandantentrennung öffentlich | `/?tenant=werk-b` | zeigt keinen Werk-A-Inhalt ✅ |
| FR-402: ein Renderer | Editor-Canvas und Public-Route nutzen `widgetRegistry` | Shared Config ✅ |

## Prototyp-Befunde (der eigentliche Wert dieses Slices)

Diese vier Fehler wären **in Produktion teuer** geworden — alle sind jetzt bekannt und dokumentiert:

| # | Befund | Wirkung | Fix im Prototyp |
|---|---|---|---|
| **B-1** | SQLite-Adapter liefert ohne `transactionOptions` eine **Stub-`beginTransaction()`**, die `null` zurückgibt (`args.transactionOptions ? beginTransaction : defaultBeginTransaction()`). | Publish wäre **nicht atomar** gewesen — ohne jede Fehlermeldung. Bei Postgres existiert das Problem nicht, aber die Annahme „Transaktion ist an" muss geprüft werden, nicht geglaubt. | `transactionOptions: { behavior: "immediate" }` in `payload.config.ts` |
| **B-2** | Payload v3 Local API erkennt eine bestehende Transaktion an **`req.transactionID`**; `req.transaction` ist deprecated und wird ignoriert. | Payload öffnet eine **zweite** Transaktion: bei SQLite sofort `SQLITE_BUSY`, bei Postgres ein stiller zweiter Rahmen → Publish-Event und Pointer wären **nicht** atomar. | `lib/transaction.ts` liefert `{ transactionID }` |
| **B-3** | SQLite nutzt numerische IDs: Relationship-Werte als **String** (aus URL/FormData) schlagen mit „invalid relationships" fehl. | Publish-Event und Seed-User wären nicht anlegbar; bei Postgres (UUID) tritt das nicht auf → Fehler bliebe bis zum DB-Wechsel verborgen. | Dokument-ID statt URL-String verwenden |
| **B-4** | `PRAGMA busy_timeout` setzt der Adapter nur auf der **Connect-Verbindung**; die Transaktionsverbindung hat keine Wartezeit (`default 0`). | Jede parallele Schreiboperation führt zu sofortigem `SQLITE_BUSY` statt zu warten. | `wal: true`, `busyTimeout: 5000`, Retry-Backoff in `lib/transaction.ts` |

**Konsequenz für den Plan:** In T-022 gehört ein expliziter Akzeptanztest „Transaktion ist aktiv" (z. B. Fehler
im zweiten Statement erzwingen → Rollback prüfen). Das ist mit `docs/task-plan.md` kompatibel und sollte dort
als AC ergänzt werden — der Prototyp liefert den Test bereits (`Rollback`-Zeile oben).

## Bekannte Abkürzungen (nicht in Produktion übernehmen)

1. **SQLite statt Aurora/Postgres** — kein Cloud-Dependency für den Spike; T-002/T-003 migrieren.
2. **`PAYLOAD_SECRET`-Fallback im Code** — nur lokal; Produktion: Secrets Manager (Tech-Spec §7).
3. **Keine Passwortrichtlinien** (≥ 12 Zeichen, Breach-Liste) — T-010.
4. **Tenant-Auflösung via `?tenant=`** statt Host-Matching — T-050.
5. **Kein CSRF-Token** bei Mutationen (nur `SameSite=Lax`) — T-010.
6. **Kein Rate-Limit** am Login — T-010/NFR-105.
7. **`"type": "module"`** ist nötig, damit `tsx` den Seed im ESM-Modus lädt (Payload ist ESM-only).

## Nächster Schritt nach dem Go/No-Go

Siehe `../docs/task-plan.md`: entweder **T-001 sauber neu starten** (Prototyp-Code ist Referenz) oder bei
No-Go den Stack wechseln — **vor** Phase 1–2, nicht danach.
