# Ordered Task Plan — Versorgungswerk-Plattform (PayloadPuck)

> Status: **Draft v2** — derived from `docs/technical-spec.md` (Draft v2), `docs/requirements.md` (Draft v3), `docs/intent.md` (Draft v2).
> v2 change: T-022 acceptance check now demands a failure injection **in the second statement** and explicit
> transaction-handle threading (prototype findings B-1/B-2, `prototype-report-10-20-2026.md`).
>
> **Aktueller Einstiegspunkt:** `docs/next-step-10-20-2026.md` — Übergabe, T-001-DoD und offene Entscheidungen.
> **Standing assumption (per project decision):** OQ-TS-1 is resolved — Payload CMS v3 + Puck + Next.js + Aurora PostgreSQL **works** for the required in-place editing and tenant scoping. No spike task exists; if the assumption breaks later, tasks T-02x (editor) are the first to revisit.
> Order rule: a task may only start when all its ⬅ predecessors are merged. Each task is sized for **one reviewable PR** (roughly 0.5–3 days).
> Every task carries **do-not-change boundaries** — files or behaviors outside its scope. A PR touching a boundary item needs explicit reviewer justification.

---

## Phase 0 — Foundation (no product features)

### T-001 — Repository bootstrap & CI skeleton
- **Goal:** A runnable monorepo with the two Next.js surfaces (admin/editor + public) and a green CI pipeline from day one.
- **Related requirement:** NFR-501 (reproducible from repository alone), A-1.
- **Expected output:** Monorepo (apps: `admin`, `public`; packages: `shared`); dev command starts both surfaces; CI runs install → lint → typecheck → unit test → build on every PR; pinned lockfile + `.nvmrc`.
- **Acceptance check:** Fresh clone → single documented command → both apps render a placeholder page; CI badge green on a trivial PR; rebuild from cache produces identical artifact.
- **Do-not-change boundaries:** No database, no AWS resources, no Payload collections yet, no domain logic. Placeholders only.

### T-002 — Infrastructure as Code base (Terraform)
- **Goal:** All AWS networking, compute, database, storage, and secrets scaffolding defined as code, deployable to a dev environment.
- **Related requirement:** C-1 (AWS, EU region), NFR-501, NFR-102 (encryption at rest), NFR-502 (health/metrics).
- **Expected output:** Terraform modules + remote encrypted state; VPC (private subnets), ECS Fargate service, Aurora PostgreSQL, S3 buckets (media, exports, backups) with KMS + public access blocked, Secrets Manager, ACM cert, CloudWatch log groups; `terraform plan` clean in CI.
- **Acceptance check:** `terraform apply` to dev creates all resources; DB not publicly reachable; S3 public access blocked (verified by config scan); state stored encrypted remotely; a second apply is a no-op (idempotent).
- **Do-not-change boundaries:** No application code deployed yet; no production environment; no Route 53 zones for real tenant domains (use a dev wildcard); no WAF rules beyond defaults (task T-066).

### T-003 — Database schema & migrations
- **Goal:** All 10 entities from tech-spec §5 exist in migrations with constraints and indexes.
- **Related requirement:** FR-103 (isolation at data layer), FR-405 (one draft + one published + 20 versions), NFR-108, NFR-406, NFR-107 (backup hooks).
- **Expected output:** Migration files for Tenant, User, Session, Page, PageVersion, Media, WidgetAllowlistEntry, PublishEvent, AuditLog, ExportJob; `tenant_id NOT NULL` on all tenant-owned tables; append-only tables with retention columns; indexes per §5; migration up/down tested.
- **Acceptance check:** Migrations apply to a clean dev DB and roll back cleanly; constraint tests fail as expected (e.g. duplicate `(tenant_id, path)`, Redakteur without `tenant_id`, nesting depth > 3 in draft JSON via CHECK or app-level test hook); EXPLAIN on the tenant-filtered hot queries uses the intended indexes.
- **Do-not-change boundaries:** No application reads/writes yet; no seed data beyond a test fixture; no media bytes in DB.

### T-004 — Tenant-scoped data-access layer & default-deny authz middleware
- **Goal:** The single most security-critical mechanism: every data access tenant-filtered, every endpoint default-deny.
- **Related requirement:** FR-103, P-1, P-2, BR-2, AC-6 (partial — full suite in T-060).
- **Expected output:** Middleware enforcing "role + tenant scope declared per route, checked before handler"; repository/query helpers that **require** a tenant context to read/write tenant-owned tables (compile-time or runtime guard); foreign-tenant access resolves to 404 with no data; session carries exactly one immutable `tenant_id`; test harness for two seeded tenants.
- **Acceptance check:** Unit tests: a query without tenant context throws; a Redakteur of tenant A requesting tenant B's page/media/draft/trash/allow-list gets 404 and zero bytes; no endpoint exists that mutates session tenant; code review confirms no raw table access bypasses the helper.
- **Do-not-change boundaries:** No product endpoints yet (login comes in T-010); no UI; do not change schema from T-003 (a migration addendum is allowed only if a guard genuinely requires it, flagged in the PR).

### T-005 — Observability baseline
- **Goal:** Every later task ships measurable from day one.
- **Related requirement:** NFR-502 (health, metrics, structured logs, alerts), NFR-204 (log hygiene).
- **Expected output:** `/api/healthz` (liveness + readiness incl. DB ping); per-route latency/error metrics; structured JSON logs with correlation ID propagation (middleware → handler → worker); alert definitions: uptime probe failure, error rate > 1 %/5 min, p95 > 5 s/5 min; log-field allow-list enforced (no secrets/PII in logs).
- **Acceptance check:** Health endpoint flips red on simulated DB outage; a simulated 500 produces one correlation-ID-linked log entry with stack trace server-side and a generic response; alert test messages fire to the ops channel; a log scan in CI fails the build if forbidden fields appear.
- **Do-not-change boundaries:** No business logic; no external uptime provider contract yet (T-067 wires it); logs must not yet contain user data because no users exist — allow-list is the guardrail.

---

## Phase 1 — Authentication & platform administration

### T-010 — Login, sessions, password policy
- **Goal:** Editors can sign in; sessions are revocable and expire after 30 min idle.
- **Related requirement:** NFR-103a (password ≥ 12, complexity, breach list), NFR-104 (session rules), NFR-101 (TLS via infra).
- **Expected output:** `POST /auth/login`, `/auth/logout`; argon2id hashing; server-side Session records; cookie HttpOnly+Secure+SameSite, opaque token only; 30-min inactivity sliding expiry + logout invalidation; login rate limiting; German login screen with all UI states (§3.1); CSRF protection on mutations.
- **Acceptance check:** Happy path: seeded Entwickler logs in, sees tenant-scoped landing. Failure paths: wrong password → generic 401 (no user enumeration); weak/breached password rejected at *set* time; idle 31 min → 401 and re-login required; token never appears in URL or logs (log scan).
- **Do-not-change boundaries:** No MFA yet (T-011); no self-service registration or password reset (out of scope per OQ-TS-4); no tenant onboarding UI.

### T-011 — MFA (TOTP)
- **Goal:** TOTP supported for all, mandatory for Entwickler, per-tenant optional for Redakteur.
- **Related requirement:** NFR-103b/c.
- **Expected output:** Enrollment + confirmation endpoints; secret encrypted at rest; login flow inserts MFA step for pending-MFA sessions; Entwickler accounts cannot skip MFA; tenant setting `mfa_for_editors` gates Redakteur enforcement; German UI for QR + code entry.
- **Acceptance check:** Entwickler without TOTP cannot reach any authenticated route; Redakteur with tenant flag on is forced through enrollment; invalid/expired TOTP codes rejected with rate limit; disabling per-tenant flag does not orphan existing secrets.
- **Do-not-change boundaries:** No WebAuthn/passkeys; no recovery-code system beyond one printed backup list per account (document in runbook); no changes to session model from T-010.

### T-012 — Tenant onboarding & configuration (Entwickler)
- **Goal:** A new fund goes live via the documented 4-step procedure.
- **Related requirement:** FR-105, BR-5, BR-18, Flow E.
- **Expected output:** `POST /api/v1/tenants` (name, legal_entity, domain/url_path, allow_list, first_editor email) and `PATCH /api/v1/tenants/{id}`; uniqueness validation on domain/path; onboarding runbook document; first-editor invite link generated (A-8, out-of-band delivery).
- **Acceptance check:** Flow E end-to-end on dev: create tenant → domain assigned → allow-list set → first Redakteur created → Redakteur logs in (T-010) and can only see her tenant (T-004 guard); duplicate domain → 409; half-created tenant never serves public traffic (status flag).
- **Do-not-change boundaries:** No self-service UI; no DNS automation beyond IaC hooks already in T-002; no bulk import; no billing.

### T-013 — User management (Entwickler)
- **Goal:** Entwickler can create, list, and deactivate editor accounts of any tenant.
- **Related requirement:** NFR-108 (account changes audited), P-3, permissions matrix.
- **Expected output:** `POST /api/v1/tenants/{id}/users`, user list, deactivate endpoint; role assignment limited to `redakteur` from this endpoint; every change writes an AuditLog entry (actor, UTC, before/after).
- **Acceptance check:** Deactivated user's session dies at next request; creating a user for tenant B while scoped to tenant A → 404; audit row exists with correct before/after JSON for each action.
- **Do-not-change boundaries:** No password reset flow; no Entwickler self-service MFA management (T-011 owns it); no export/deletion (T-062).

### T-014 — Administrative audit log (NFR-108)
- **Goal:** Account, tenant-config, and allow-list changes are immutably traceable for ≥ 12 months.
- **Related requirement:** NFR-108, P-3.
- **Expected output:** Append-only AuditLog writer used by T-012/T-013; `GET /tenants/{id}/audit-log` with filters (entity_type, from, to) + CSV export; Entwickler-only; retention job stub (prune after 12 months, no earlier).
- **Acceptance check:** Attempting UPDATE/DELETE on AuditLog via application credentials fails (DB privilege test); filters return correct subsets; CSV export opens with UTF-8 German umlauts intact; Redakteur requesting the endpoint → 403.
- **Do-not-change boundaries:** PublishEvent is separate (T-022); no UI beyond a minimal table view; no SIEM integration.

---

## Phase 2 — Content core (API-first, before editor UX)

### T-020 — Page entity & CRUD
- **Goal:** Pages can be created, listed, read, renamed, and path-validated per tenant.
- **Related requirement:** FR-102 (create from template, blank exists), FR-104 (delete → trash, moved to T-024), BR-B-1.
- **Expected output:** `GET/POST/PATCH /api/v1/pages` per tech-spec §6; path normalization, uniqueness per tenant, reserved prefixes blocked; template registry with mandatory blank template; page list filters (status, search).
- **Acceptance check:** Create/list/read/rename work within tenant; foreign-tenant page → 404; `/admin`-prefixed path → 400; duplicate path → 409; German validation messages per field.
- **Do-not-change boundaries:** No draft tree yet beyond an empty jsonb placeholder; no publish; no Puck integration; no delete (trash in T-024).

### T-021 — Draft save, auto-save, conflict detection
- **Goal:** Drafts persist with ≤ 30-day-old auto-save semantics: explicit save + 60 s auto-save + stale-draft detection.
- **Related requirement:** FR-401, NFR-404 (save ≤ 2 s p95), OQ-TS-3 (last-write-wins + 409 warning assumed).
- **Expected output:** `PATCH /pages/{id}` storing draft jsonb (depth ≤ 3 enforced at write), `draft_saved_at`; optimistic-concurrency token → 409 with conflict payload on stale write; German conflict UI hook (warning, "reload / overwrite").
- **Acceptance check:** Two concurrent saves: second gets 409 with latest server state; nesting depth 4 rejected with German message; save of ≤ 50-widget page under 2 s p95 in local load check; draft survives session expiry (server-side persistence proven by re-login test).
- **Do-not-change boundaries:** No publish semantics; no undo/redo (client-side, T-033); no PageVersion rows yet.

### T-022 — Atomic publish / unpublish + CDN purge hook + PublishEvent
- **Goal:** Publish is all-or-nothing, audited, and triggers cache invalidation.
- **Related requirement:** FR-403, FR-404, FR-406, BR-B-5/6/8, NFR-404 (publish ≤ 2 s p95).
- **Expected output:** `POST /pages/{id}/publish` and unpublish; single DB transaction (draft → published pointer + PageVersion insert + PublishEvent append); post-commit purge hook interface (CDN stub in dev, CloudFront in T-050); explicit-action-only (no scheduler exists).
  - The transaction handle must be **passed explicitly to every write** in the unit of work. „The ORM joins the transaction automatically" is a claim to verify, not an assumption (B-2 in `prototype-report-10-20-2026.md`).
- **Acceptance check:** Failure-injection test **in the second statement** (PublishEvent insert fails after the pointer update): pointer unchanged, no version row, no event row — this ordering is what distinguishes a real transaction from a silently disabled one (B-1); PublishEvent contains actor/UTC/page/version; concurrent publish of same page serializes (one wins, one gets 409); no code path auto-publishes (grep-gate in CI for publish invocation sites).
- **Do-not-change boundaries:** No history/restore yet (T-023); no public rendering (T-050); no scheduled publishing (out of scope, FR-404).

### T-023 — Publish history & version restore (Entwickler)
- **Goal:** Last 20 published versions per page inspectable and restorable.
- **Related requirement:** FR-405, Flow D.
- **Expected output:** `GET /pages/{id}/versions`; `POST /pages/{id}/versions/{vid}/restore` (Entwickler-only, atomic, creates a new version referencing `restored_from_version_id`); worker pruning to 20 (stub wired in T-068).
- **Acceptance check:** Publish 21 times → list shows 20; restore of v3 makes v3 content live atomically and appends PublishEvent(action=restore); Redakteur → 403; restore of pruned version → 404.
- **Do-not-change boundaries:** No diff view; no preview of a version (single-preview semantics FR-402 — editing view only); no draft interference (restore touches published pointer only).

### T-024 — Trash with 30-day recovery
- **Goal:** Deleted pages are recoverable 30 days, then permanently purged.
- **Related requirement:** FR-104, Flow F, BR-3 (trashed never public).
- **Expected output:** `DELETE /pages/{id}` → `deleted_at` set, page excluded from all public and editor lists except trash; `GET /trash` with `days_remaining`; `POST /trash/{id}/restore`; purge job (T-068) permanently deletes after 30 days with purge log entry; 410 for already-purged.
- **Acceptance check:** Delete → public route for that path returns 404 immediately (and CDN purge fires if previously cached); restore returns page with last saved content; restore after purge → 410 with German message; isolation: tenant A cannot list or restore tenant B's trash.
- **Do-not-change boundaries:** No soft-delete for media here (T-041); no undo toast beyond standard; permanent purge worker executes only via T-068 scheduling.

### T-025 — Widget registry, allow-list enforcement, nesting rules
- **Goal:** Widgets are developer-defined, versioned in code, tenant-filtered, depth-limited.
- **Related requirement:** FR-202 (depth ≤ 3), FR-204 (registry + allow-list), BR-4.
- **Expected output:** Widget registry package (key, version, param schema, component, accessibility metadata); `PUT /tenants/{id}/allow-list` (Entwickler); draft-tree validation against registry + allow-list at write time; registry version recorded per allow-list entry.
- **Acceptance check:** Placing a non-allow-listed widget in a draft → 400; allow-list accepts only registered keys; depth > 3 → 400 German message; widget param validation rejects unknown keys; a registry widget failing the axe scan is blocked by CI gate (T-051 wires the scan).
- **Do-not-change boundaries:** No visual editor yet — validation is API-level; only ship the blank template + 2–3 seed widgets (Heading, Text, Image) here; full widget set in T-051.

---

## Phase 3 — In-place editor UX (the decisive criterion)

### T-030 — Shared renderer: editor canvas ≡ public render
- **Goal:** One renderer used by both surfaces, guaranteeing AC-3 identical rendering.
- **Related requirement:** FR-402 (single preview semantics), AC-3.
- **Expected output:** `shared` package renderer component mapping draft tree → widget components; admin canvas wraps it with draft badge + click targets; public route wraps it in T-050 (stub here renders inside admin only); screenshot-comparison test harness (ignoring draft badge).
- **Acceptance check:** Same draft tree renders pixel-identical in canvas vs. the T-050 stub route (screenshot diff < 0.1 %); adding a widget to the registry makes it render in both without renderer changes.
- **Do-not-change boundaries:** No editing behavior yet (read-only render); no CDN; no new widgets beyond T-025's seeds.

### T-031 — In-place text editing (≤ 500 ms feedback)
- **Goal:** Click a text block → edit where it stands → change visible ≤ 500 ms, no reload.
- **Related requirement:** FR-301, FR-303, AC-15, PRD US-001.
- **Expected output:** Click-to-edit on text widgets (contentEditable/input overlay at rendered position); optimistic UI update + debounced save through T-021 endpoint; autosave indicator states ("Gespeichert um HH:MM", error+retry); keyboard operable (focus enters block, ⌘S saves).
- **Acceptance check:** Instrumented test: 20 text edits, p95 ≤ 500 ms perceived (optimistic paint) and server persist ≤ 2 s; reload mid-edit loses at most the unsaved keystrokes since last auto-save, never the whole edit; axe scan of the canvas editing states passes.
- **Do-not-change boundaries:** No image editing (T-032); no block structure changes (T-033); no undo/redo here.

### T-032 — Image replacement & inline alt text
- **Goal:** Click image → replace (upload or library) or edit alt text inline.
- **Related requirement:** FR-302, FR-305 (upload path reused), PRD US-004.
- **Expected output:** Click-image modal (upload new / pick from media library); inline alt-text field (warning if empty at save); replacement reflected ≤ 500 ms; upload goes through T-040 endpoint (this task consumes it — see predecessor note: T-040 must land first or in the same PR pair).
- **Acceptance check:** Replace with library asset updates the block without reload; oversize/wrong-type upload shows inline German error, previous image preserved (Flow C failure path); empty alt triggers warning, not a hard block (NFR-302 severity).
- **Do-not-change boundaries:** No crop/filter tools; no media library UI itself (T-040/T-041); no drag-drop of images between blocks.

### T-033 — Block structure controls: add, move, delete, undo/redo
- **Goal:** Full block lifecycle without developer help, with keyboard parity and 20-step undo.
- **Related requirement:** FR-203 (DnD + keyboard), FR-205 (undo/redo 20), NFR-303, PRD US-002/US-005, Flow B.
- **Expected output:** Add-widget picker (allow-listed only); drag-and-drop reorder + move-up/move-down buttons with accessible names; delete with confirm; client-side undo/redo stack (20 entries, in-place edits + add/move/delete), keyboard shortcuts; nesting UI blocks depth 3 with German message.
- **Acceptance check:** Flow B scripted walkthrough passes (two-column, nest to depth 2, attempt depth 4 → blocked); keyboard-only add+move+delete completable (AC-16 prep); undo/redo restores exact prior state across 20 mixed operations; canvas stays responsive with 50 widgets (NFR-404 open-page ≤ 2 s).
- **Do-not-change boundaries:** No publish button here (T-022 endpoint exists; wire in T-034); no cross-page operations; undo stack is session-local, never persisted (state ownership rule).

### T-034 — Editor shell: page list, save/publish wiring, German UI states
- **Goal:** The editor screen a Redakteur actually lands on — complete core workflow login → edit → add → save → publish.
- **Related requirement:** FR-401/403/404, AC-1, NFR-303, PRD Flow A.
- **Expected output:** Page list screen (status, filters, trash entry point); editor shell binding canvas + save/publish controls; explicit Publish (disabled while unsaved changes, "erst speichern"); draft badge; all UI states (loading/empty/error/success/permission-denied) in German; autosave 60 s timer.
- **Acceptance check:** AC-1 dry run: a tester completes login → open → edit text → add widget → move it → save → publish unaided, no reloads except final public check; expired-session overlay preserves draft (re-login without loss); publish failure keeps draft intact with retry (Flow A failure path).
- **Do-not-change boundaries:** No trash UI yet (T-04x screen batch); no media library screen; no version history screen (Entwickler, later task).

---

## Phase 4 — Media library

### T-040 — Media upload, metadata, S3 storage
- **Goal:** Tenant-scoped media library with validated uploads.
- **Related requirement:** FR-305, NFR-104-adjacent (≤ 2 s upload ≤ 5 MB), tech-spec §5 Media.
- **Expected output:** `POST /media` (multipart, jpg/png/webp/pdf, ≤ 20 MB, MIME sniffing, sanitized filename), `PATCH /media/{id}` (rename, alt text), `GET /media`; bytes → S3 (KMS), metadata → DB; library grid screen with upload dropzone.
- **Acceptance check:** 21 MB upload → 413 German message; disguised executable (wrong MIME) → 400/422; rename blocked for path separators; upload of 5 MB ≤ 2 s p95 locally; isolation: tenant A's media invisible to tenant B.
- **Do-not-change boundaries:** No usage references yet (T-041); no image processing pipeline (resize variants deferred — could-have); no CDN wiring for media URLs (T-050).

### T-041 — Usage references & safe delete
- **Goal:** Editor never breaks a live page by deleting an image still in use.
- **Related requirement:** FR-305 (usage references), PRD US-006, tech-spec BR-B-16 media rules.
- **Expected output:** Usage index maintained on draft save (`usage_index` jsonb); `GET /media/{id}/usage` (page titles + paths); `DELETE /media/{id}` → 409 with usage list if referenced; `force` param for override; soft-delete grace 30 days + S3 lifecycle removal.
- **Acceptance check:** Reference a media item on a page, save draft → usage lists that page; delete → 409 with list; force-delete → 404 on that block's render with graceful placeholder, no 500; unreferenced asset deletes cleanly.
- **Do-not-change boundaries:** No reverse navigation UI beyond the usage list; no bulk operations; no document (pdf) preview rendering.

---

## Phase 5 — Public site & widget set

### T-050 — Public routes, CDN caching, cache invalidation
- **Goal:** Published pages served from EU CDN; drafts never reachable publicly.
- **Related requirement:** BR-3, NFR-401 (LCP ≤ 2.5 s), NFR-402 (EU POPs, ≥ 90 % hit), FR-403 (purge on publish).
- **Expected output:** Public SSR route rendering published version only (T-030 renderer); CloudFront distribution (EU-only) in Terraform; cache policy (published HTML cached, admin/API never); purge integration wired to T-022 hook; draft/trash/unpublished URL probing returns 404 and **no CDN caching of 404-with-draft-leak** (negative caching excluded for tenant paths).
- **Acceptance check:** Published page loads from cache (header proof) and after publish appears new content post-purge (≤ 60 s measured); direct URL probe of draft/trashed page → 404 for anonymous curl with cold cache (BR-3 test in CI); Lighthouse mobile 4G on pilot page ≤ 2.5 s p75 (AC-9 prep); all CloudFront POPs EU-verified.
- **Do-not-change boundaries:** No redirects/sitemaps/meta SEO tooling (out of scope); no cookies for visitors (NFR-202 — verify zero Set-Cookie on public routes); no media URL redesign beyond CDN proxying.

### T-051 — MVP widget set with accessibility DoD gate
- **Goal:** The widgets editors actually need, each passing the accessibility definition of done, with a CI gate.
- **Related requirement:** NFR-301/302, FR-204, PRD S-3, AC-7 (prep).
- **Expected output:** Widget set: Heading, Text, Image, TwoColumn layout, Card, Accordion, LinkList, CTA, **TabNavigation** (aus Annex A A-01 — verifiziert 21.10.2026: Scrivito-Tab-Navigation ist `ul`/`li`-**Navigation**, kein Inhalt umschaltendes Element, daher kein FR-402-Konflikt); **O-02 entschieden (21.10.2026): `TabNavigation` und `LinkList` bleiben zwei getrennte Widgets** (O-02) — Feld-Schema (`{label, href}`-Repeater) und Link-Validierung gegen den eigenen Tenant werden geteilt; adjust further with Annex A when available — OQ-TS-2; each: semantic HTML, keyboard operable, focus visible, ≥ 4.5:1 contrast, alt field where applicable; CI job: axe scan per widget/template, failing widget **blocked from production allow-list**; manual spot-check protocol doc (5 pages/tenant).
- **Acceptance check:** axe scan zero critical/serious across all default templates + widgets; a deliberately broken widget PR is blocked by CI; two-column page with ≥ 3 widgets incl. one nested renders AC-3-identical in editor vs. public.
- **Do-not-change boundaries:** No new layout paradigms beyond two-column + full-width (FR-201); no widget marketplace/versioning service (registry stays in code); Annex A gaps get flagged, not silently skipped.

---

## Phase 6 — Cross-cutting requirements

### T-060 — Automated tenant-isolation test suite (AC-6 gate)
- **Goal:** Every tenant-scoped endpoint provably leak-free; suite runs on every merge.
- **Related requirement:** FR-103, P-1, BR-3, AC-6.
- **Expected output:** Generated suite enumerating all tenant-scoped endpoints (pages, media, drafts, previews, trash, versions, allow-lists, exports) with a Redakteur-of-A → tenant-B probe matrix; asserts 404/403 and zero data in body; draft/preview/trash direct-URL probes included; CI gate, zero-failure policy.
- **Acceptance check:** Suite green on current endpoint set; deliberately removing the tenant filter in a test branch turns the suite red (negative proof); suite covers new endpoints automatically via route introspection (or fails loudly when routes are unlisted).
- **Do-not-change boundaries:** Performance assertions belong to T-065; no load generation here; do not weaken product code to satisfy the suite — failures fix the product.

### T-062 — GDPR account export & deletion
- **Goal:** Editors can export their data and request deletion; audit trails anonymized, not destroyed.
- **Related requirement:** NFR-201, NFR-203 (DPA doc task, no code), BR-B-15.
- **Expected output:** `GET /account/export` (JSON: profile, activity referencing own actions); `DELETE /account` → 202, deletion ≤ 30 days, PublishEvent/AuditLog rows keep `actor_opaque_id`, personal fields nulled; retention job (T-068) executes scheduled deletions; DPA checklist doc for AWS + sub-processors.
- **Acceptance check:** Export contains only requesting user's data (no tenant peers); after deletion: login fails, personal fields gone, audit rows still queryable by opaque ID with correct event data; deletion never removes PublishEvents (count invariance test).
- **Do-not-change boundaries:** No member data (Phase 2); no cookie consent machinery (nothing to consent to, NFR-202); no data-processing beyond account scope.

### T-063 — Full export & re-import (lock-in protection)
- **Goal:** One archive per tenant (or platform) that re-imports into a clean instance.
- **Related requirement:** NFR-504, AC-18, BR-B-17.
- **Expected output:** `POST /exports` → async ExportJob → S3 signed URL (24 h); archive: pages JSON (layout tree + widget params), media binaries (original), tenant config; documented re-import procedure + `POST /imports` (Entwickler, clean instance only).
- **Acceptance check:** AC-18 script: populated staging tenant → export → import into clean instance → page count, layout trees, media counts match (documented comparison); signed URL expires; export of tenant A contains no tenant B bytes.
- **Do-not-change boundaries:** No incremental sync; no migration from Scrivito (out of scope); no cross-tenant import; export does not include audit logs (separate concern, retention-owned).

### T-064 — Backup & restore drill
- **Goal:** Backups exist, and restoring into a clean environment is proven — not assumed.
- **Related requirement:** NFR-107, AC-10.
- **Expected output:** AWS Backup daily schedule, 30-day retention, KMS-encrypted; documented restore runbook; one full restore into clean env **before go-live** with RTO/RPO recorded; quarterly drill added to ops calendar.
- **Acceptance check:** AC-10 evidence pack: restore executed, content/media/config verified present, RTO/RPO values written down; backup job failure triggers alert (T-005 channel).
- **Do-not-change boundaries:** No app-code changes except restore-doc fixes; no cross-region replication decision (out of scope for MVP, flag if asked); no test-data seeding into prod backups.

### T-065 — Load test (NFR-601 profile)
- **Goal:** Prove performance targets at specified scale before pilot.
- **Related requirement:** NFR-601, NFR-401/404, AC-9/AC-15 (measurement method).
- **Expected output:** Load-test env (20 tenants × 100 pages × 500 assets seeded); scenario: 50 concurrent Redakteure (mixed edit/save/publish) + 500 concurrent visitors; results report against 500 ms / 2 s / LCP targets; bottleneck list with fixes.
- **Acceptance check:** All NFR-601 targets met or deviations documented with remediation plan and re-test date; editor p95 and public p75 numbers reproducible from the published report.
- **Do-not-change boundaries:** Fixes discovered here become separate tasks, not edits inside the test task; no scale target changes (25-tenant headroom is architecture's, already covered by the 20-tenant profile).

### T-066 — Hardening: WAF, DAST pipeline, pen-test gate
- **Goal:** OWASP Top 10 verified by tooling; pen-test findings resolved before go-live.
- **Related requirement:** NFR-105, AC-8, tech-spec §7.
- **Expected output:** WAF rules in Terraform (T-002 leftovers); DAST scan (authenticated + unauthenticated crawl) in release pipeline; SBOM + dependency/license audit gate; external/independent pen test scheduled; finding-triage process.
- **Acceptance check:** DAST clean of High/Critical on release candidate; pen-test report exists with **no unresolved High/Critical**, medium findings dated (AC-8); secrets scan proves no keys in repo/images; WAF blocks a standard probe set in a tabletop.
- **Do-not-change boundaries:** No feature work to "fix" findings here — findings spawn tasks; no security-baseline-for-portal (NFR-106/AC-13 is Phase-2 gating, not MVP).

### T-067 — Deployment pipeline: rolling/blue-green, rollback, monitoring cutover
- **Goal:** Zero-downtime deploys and a rollback a tired on-call engineer can execute.
- **Related requirement:** NFR-501 (reproducible, ≤ 10-min rollback), NFR-503 (no downtime), AC-17.
- **Expected output:** ECS rolling/blue-green deploy from CI on merge to main; one-command documented rollback (≤ 10 min); external uptime monitoring (2 EU probes, 1-min) wired to T-005 alerts; maintenance-window procedure (avoid 08:00–17:00 CET or 5-business-day notice).
- **Acceptance check:** AC-17 rehearsal: business-hours deploy, external monitor shows no interruption > 30 s; rollback drill completes ≤ 10 min with state intact (DB migrations backward-compatible — checked in T-003 down-migrations); every deploy reproducible from a clean checkout.
- **Do-not-change boundaries:** No app features; no multi-region failover; no blue/green for the database (expand-contract migrations only).

---

## Phase 7 — Pilot readiness & handover

### T-070 — Background workers scheduling & retention enforcement
- **Goal:** All time-based rules actually execute: trash purge (30 d), history prune (20), session sweep, retention (12 mo), export expiry, deletion queue.
- **Related requirement:** FR-104, FR-405, NFR-108/NFR-406 retention, NFR-201 deletion ≤ 30 d, tech-spec §4.5.
- **Expected output:** Worker task in ECS running the job set on schedule; idempotent jobs; job metrics + failure alerts; job log entries (purge actions).
- **Acceptance check:** Time-compressed test env: aged fixtures (31-day trash, 21st version, expired sessions, due deletions) all processed in one cycle; re-running a cycle changes nothing (idempotence); a failing job alerts and does not block user traffic.
- **Do-not-change boundaries:** No new retention policies (durations are requirement-fixed); no cron in app containers outside the worker task; user-facing flows unchanged.

### T-071 — Onboarding & operations documentation pack
- **Goal:** A Entwickler who is not the author can onboard a fund, restore a backup, roll back a deploy, and audit a publish.
- **Related requirement:** FR-105 (documented steps), NFR-501/507-adjacent (runbooks), AC-10/AC-17 evidence.
- **Expected output:** Runbooks: tenant onboarding (4 steps + checklist), backup restore, rollback, publish-restore (Flow D), incident alerts playbook, GDPR request handling; architecture-review checklist for Phase 2 readiness (FR-601 a–c questions, to be answered in the AC-12 review — document the questions, not the answers).
- **Acceptance check:** Tabletop: a second Entwickler executes the onboarding runbook on staging unaided; restore and rollback runbooks each executed once end-to-end; every runbook has been followed literally at least once (evidence link in each doc).
- **Do-not-change boundaries:** Documentation-only task — no code changes beyond fixing discrepancies discovered (which become their own tasks if nontrivial).

### T-072 — Pilot go-live gate: AC-1 / AC-7 / AC-14 evidence run
- **Goal:** Execute the acceptance measurements that gate pilot launch.
- **Related requirement:** AC-1 (unaided workflow), AC-7 (WCAG audit), AC-9 (LCP), AC-14 (survey), AC-16 (keyboard-only), PRD metrics.
- **Expected output:** Test protocol results: AC-1 unaided run with pilot editors; WCAG audit (automated + manual spot check, 5 pages); LCP measurement (3 runs, p75); keyboard-only workflow result; ≥ 5-editor Likert survey instrument ready for post-trial (AC-14 runs after go-live — instrument prepared now); go-live sign-off sheet listing every AC with evidence or dated exception.
- **Acceptance check:** Sign-off sheet complete: AC-1/7/9/16 evidenced green, pen-test (T-066) green, cost sheet placeholder attached (OQ-TS-7 pending management figure — document as open, not blocking technical go-live); any red item spawns a remediation task before DNS cutover.
- **Do-not-change boundaries:** Measurement task — no feature fixes inside it; fixes are new tasks slotted before go-live; survey results (AC-14) documented post-trial, not fabricated here.

---

## Dependency graph (order summary)

```
T-001 ─┬─ T-002 ─ T-003 ─ T-004 ─ T-005
       │                └────┬────┘
       │   Phase 1:  T-010 ─ T-011
       │             T-012 ─ T-013 ─ T-014
       │   Phase 2:  T-020 ─ T-021 ─ T-022 ─ T-023
       │                    └─ T-024      └─ T-025
       │   Phase 3:  T-030 ─ T-031 ─ T-033 ─ T-034
       │                    └─ T-040 ─ T-032
       │   Phase 4:  T-040 ─ T-041
       │   Phase 5:  T-050, T-051        (need T-025/T-030)
       │   Phase 6:  T-060 (CI gate, after T-02x endpoints)
       │             T-062, T-063, T-064, T-065, T-066, T-067
       │   Phase 7:  T-070 (jobs), T-071 (docs), T-072 (gate)
```

Parallelizable windows: Phase 1 ∥ Phase 2 (after T-005); T-062 ∥ T-063 ∥ T-064 after Phase 2; T-066/T-067 after T-050.

## Out-of-plan (tracked, not scheduled)
| Item | Why not a task | Tracking |
|---|---|---|
| **Annex A (Scrivito-Paritätscheckliste)** | **angelegt** unter `docs/annex-a-scrivito-parity.md` (21.10.2026); erster Befund A-01: Tab-Navigation = `ul`/`li`, **Navigation**, kein Inhalt umschaltendes Widget → Widget `TabNavigation`, kein FR-402-Konflikt. **O-02 entschieden:** zwei getrennte Widgets. Noch offen: O-01, O-03, Sektionen §3.1–3.3. Blockiert weiterhin den Widget-Freeze (OQ-TS-2) | Product owner (nicht Engineering) | Input to T-051 review |
| Portal security baseline (NFR-106/AC-13) | Phase-2 gate, not MVP | FR-601 review (T-071 checklist seeds it) |
| Cost baseline € (OQ-TS-7) | Management decision | AC-11 evidence via T-072 sheet |
| Concurrent-edit policy change (OQ-TS-3) | Assumed last-write-wins + 409; revisit only with product objection | T-021 acceptance holds the assumption |
| Undecided features (OQ-TS-4): forms, search, news, custom domains, password reset | PRD §7 undecided list — each becomes a task pair (backend+frontend) once decided | PRD §7 |
| Missing draft-technical-spec (OQ-TS-8) | Diff needed if recovered | Before plan sign-off |
