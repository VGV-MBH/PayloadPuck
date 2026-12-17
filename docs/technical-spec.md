# Technical Specification — Versorgungswerk-Plattform (PayloadPuck)

> Status: **Draft v2** — derived from `docs/requirements.md` (Draft v3) and `docs/prd.md` (Draft v2).
> v2 changes: §5.1 identity/type contract (D-1), §9 fail-closed transaction + lock-conflict rows — both from
> prototype findings B-1…B-4 (`prototype-report-10-20-2026.md`).
> ⚠️ **Provenance note:** This spec was requested to be based on a `draft-technical-spec.md` which
> **does not exist** in this working copy (searched 2026-10-20). It is therefore built directly from
> requirements + PRD. If the draft resurfaces, diff before sign-off.
> ⚠️ **Stack decision (C-8):** Requirements are application-stack-neutral. This spec commits to a
> concrete stack to be implementable — the commit is an **assumption (A-1)** pending architecture
> sign-off in open question **OQ-TS-1**.
> Traceability: `[REQ:FR-301]` = requirement ID; `[PRD:S-2]` = PRD scope item.

---

## 1. System Overview

**System name:**
Versorgungswerk-Plattform (working title "PayloadPuck") — multi-tenant CMS platform for German
public fund organizations.

**Purpose:**
Hosts 5–20 independent fund websites ("tenants") on one platform, each with its own public website,
content, media, and editor accounts. Provides fund editors an in-place visual page editor
(draft → explicit atomic publish) with tenant isolation enforced server-side. Public pages are
served from an EU-only CDN at WCAG 2.1 AA conformance.

**Primary users:**
- **Redakteur** (fund content editor) — non-technical; edits and publishes pages of exactly one fund.
- **Entwickler** (developer = system administrator) — builds widgets, onboards tenants, audits, restores versions; no separate admin role exists.
- **Public visitor** (citizen) — reads published pages anonymously, no cookies beyond technically required ones.
- *(Phase 2, not built here: Mitglied — fund member with federated login.)*

**Core capabilities:**
- Create/edit/delete pages per tenant; two-column + full-width layouts; widgets nested ≤ 3 levels.
- In-place visual editing: click-to-edit text, click-to-replace image with inline alt text; feedback ≤ 500 ms without page reload.
- Draft lifecycle: explicit save, auto-save every 60 s, single preview semantics (editing view = preview), explicit atomic publish, unpublish; 20-version publish history restorable by Entwickler.
- Media library per tenant: upload (jpg/png/webp/pdf, ≤ 20 MB), rename, delete, usage references.
- Undo/redo of last 20 editing actions (client session).
- Per-tenant widget allow-list; widgets defined and versioned by developers in code.
- Trash with 30-day recovery; publish and administrative audit logs (≥ 12 months).
- Full platform export (pages + media + config) with documented re-import.

**System boundary:**
This system includes: tenant-scoped content management (pages, media, widgets), the editor
application, public page rendering, authentication and authorization, audit/publish logging,
backup/restore, export/import, health/metrics/logging, infrastructure-as-code for AWS (eu-central-1).
This system does not include: automated Scrivito content migration (FR-5xx reserved), member portal
and federated identity (Phase 2), visitor tracking/analytics, SEO tooling, redirects, sitemaps,
billing, pension/contribution calculations, i18n, approval workflows, scheduled publishing,
self-service tenant onboarding, non-technical admin UI, email/marketing automation.

**External dependencies:**
- **AWS (eu-central-1)** — hosting platform (decided constraint C-1): compute (ECS Fargate or equivalent), Aurora PostgreSQL, S3, CloudFront (EU POPs only), ACM, KMS, WAF, Secrets Manager, Route 53, CloudWatch.
- **npm registry / vendor packages** — Payload CMS, Puck editor, Next.js, Postgres driver (supply-chain reviewed; pinned versions).
- **Have I Been Pwned / breach-list provider** — offline screening list for password checks at account creation and password change.
- **External uptime monitoring** (≥ 2 EU probes, 1-min interval) and **DAST scanning** tooling in CI.
- *(No other integrations in MVP — no payment, no email provider, no third-party analytics.)*

**Assumptions:**
- **A-1:** Application stack = **Payload CMS v3 + Puck editor + Next.js + Aurora PostgreSQL**, containerized, on AWS eu-central-1 (see OQ-TS-1; the idea document names these as candidates, this spec makes them concrete).
- **A-2:** 5–20 tenants in year one, each ≤ ~100 pages and ≤ ~500 media assets (per NFR-601 load profile); extensible to 25 tenants without re-platforming.
- **A-3:** Editors use evergreen desktop browsers only (Chrome/Firefox/Safari, current − 1 major) for the editing view; public pages support the same browsers plus mobile (see OQ-TS-7).
- **A-4:** All content and CMS UI are German (C-4); no i18n machinery in the data model.
- **A-5:** Developers perform all admin operations via code, CLI, or direct authenticated admin access — no admin UI is built (BR-5).
- **A-6:** DNS/TLS certificates per tenant domain are provisioned via Route 53 + ACM by IaC, not by editors.
- **A-7:** A tenant's identity as "one fund = one website" holds (BR-1); cross-fund editing is excluded (BR-2/P-2) — an editor working for two funds has two accounts.
- **A-8:** Email delivery is out of MVP scope; account invitations are delivered by the Entwickler copying an invite link out-of-band (FR-105 onboarding step (d)).

---

## 2. Architecture Overview

**Architecture style:**
**Modular monolith with a split serving path.** One application codebase and one relational
database, deployed as stateless containers; a single deployable artifact serves two Next.js
surfaces from the same code (admin/editor app and public site renderer), plus background workers
from the same image. Not microservices: at 5–20 tenants and a small team, service boundaries would
add operational cost without a scaling need — the load test profile (NFR-601: 50 concurrent
editors, 500 concurrent visitors) is comfortably handled by one horizontally scaled deployment
behind a CDN.

**Main components and responsibilities:**

| Component | Owns | Must not own |
|---|---|---|
| **CDN / Edge (CloudFront, EU POPs only)** | TLS termination, static asset caching, cached responses of published pages, cache invalidation on publish | Any draft content; any authorization decision; cookies for public visitors |
| **Web app (Next.js, two routes: `/admin/*` and public)** | Editor UI incl. Puck visual editor; public page rendering; client-side undo/redo; optimistic sub-500 ms feedback | Business rules; tenant scoping decisions; secrets; direct database access outside the data-access layer |
| **API layer (Payload REST + custom endpoints)** | All CRUD, publish/unpublish, trash, restore, export/import, auth/session endpoints; input validation; authorization checks | Rendering; CDN invalidation internals (calls a hook only) |
| **Domain layer (inside the monolith)** | Tenant scoping middleware, publish atomicity, version retention rules, allow-list enforcement, audit recording | HTTP concerns; UI state |
| **Database (Aurora PostgreSQL, single cluster)** | All persistent state: tenants, users, pages, versions, media records, allow-lists, audit/publish logs | File bytes (media binaries live in S3) |
| **Object storage (S3, KMS-encrypted)** | Media file bytes, export archives, database backups (via AWS Backup) | Metadata (lives in DB); public URL minting (CDN does it) |
| **Background worker (same image, separate task)** | Trash cleanup (30-day purge), publish-history pruning (keep 20), audit-log integrity checks | User-triggered actions; anything requiring < 1 s latency |
| **Observability (CloudWatch + structured logs)** | Health endpoints, per-route latency/error metrics, correlation-ID logs, alerts | Storing personal data or secrets in logs (NFR-204) |
| **IaC (Terraform)** | Every AWS resource, reproducible deploy, rollback procedure | Application-level configuration that belongs in the DB (tenant config) |

**Data flow (example: editor publishes a page):**
1. Editor clicks *Publish* in the Puck editor → browser sends `POST /api/pages/{id}/publish` with session cookie + CSRF token to the API layer.
2. API authenticates session (≤ 30 min idle), authorizes (Redakteur of this tenant only), validates the draft.
3. Domain layer runs **one transaction**: promote draft → published version, create new page-version record, increment version, write publish event (actor, UTC, page ID, version ID).
4. On commit, a **cache-invalidation hook** sends purge for that page's public URLs to CloudFront.
5. CDN re-fetches the published page on next request (cache miss), renders it from the published version, and caches ≥ 90 % hit ratio going forward.
6. API returns 200 with the new version ID; the editor UI shows "published" and disables draft badge.

**State ownership:**
- *Published content* — database only; CDN holds only disposable cached copies.
- *Draft content* — database (authoritative, auto-saved server-side every 60 s) + editor client state (undo/redo stack of last 20 actions, per session, never persisted).
- *Sessions* — server-side session records in the database (revocable), cookie holds only an opaque token.
- *Media bytes* — S3; *media metadata + usage references* — database.
- *Audit/publish logs* — append-only database tables; never updated or deleted before retention expiry.
- *Tenant configuration* — database; *infrastructure config* — Terraform state (encrypted remote state).

**Trade-offs (why this is acceptable for this version):**
- **Monolith over services:** team size and tenant count don't justify distributed systems; the domain layer keeps a future split possible (isolation is already scoped per request via tenant middleware).
- **Single shared database with mandatory `tenant_id` scoping over database-per-tenant:** 20 databases would make migrations, backups, and export (NFR-504) 20× more expensive; row-level scoping + an automated isolation suite (AC-6) gives equivalent verifiable isolation. *(Physical separation was explicitly declared an architecture decision, not a requirement — FR-103.)*
- **Split serving path (admin vs. public routes) in one deployable:** public visitors never touch the editor bundle (performance, attack surface), yet one artifact keeps deploy and rollback simple (NFR-501/503).
- **Draft-as-database-record (not real-time collaborative doc):** no CRDT/OT complexity; concurrent-edit policy is last-write-wins with a conflict warning (OQ-TS-5) — acceptable because BR-10 has no review workflow and fund sites have few editors per page.
- **CDN-invalidated SSR over static export:** pages change rarely and are cacheable ≥ 90 %, but publish must be visible without redeploy — CDN purge on publish gives both.

---

## 3. Frontend Requirements

### 3.1 Screens / pages

| Screen | Purpose | Key elements |
|---|---|---|
| **Login** | Authenticate editor | Email, password, "remember device" *(no)*, TOTP step (Entwickler mandatory, Redakteur optional per tenant), language: German only |
| **Page list (tenant-scoped)** | Navigate own tenant's pages | Table: title, path, status (draft/published/both), last editor, last published at; filters: status, text search; actions: open, delete (→ trash) |
| **Trash view** | Recover deleted pages | Table: title, deleted at, days remaining (of 30); action: restore |
| **Visual editor (core screen)** | In-place editing of one page | Puck canvas (renders page exactly as public), component sidebar (allow-listed widgets only), inline text/image editing, draft badge overlay, save state indicator ("Gespeichert um HH:MM"), publish button, undo/redo buttons + keyboard shortcuts, move-up/move-down controls per block |
| **Publish history** *(Entwickler only)* | Inspect/restore versions | Table: version ID, published at, actor; actions: restore, view |
| **Media library** | Manage tenant assets | Grid: thumbnail, filename, size, type, usage count; upload dropzone; actions: rename, delete (blocked/warned if in use), "show usage" |
| **Audit log** *(Entwickler only)* | Review admin + publish actions | Filterable table: actor, timestamp (UTC+locale display), action, entity, before/after diff; CSV export |
| **Public pages** | Read published content | Server-rendered HTML per published page; no auth; no non-essential cookies |

### 3.2 Components
- **Block/canvas renderer** — same component set and renderer used in editor canvas and public site (single source of truth, serves FR-402 and AC-3 screenshot-identical rendering).
- **Inline text editor** — clicking a text block turns it into an input surface in place; blur or ⌘S commits to draft.
- **Image picker modal** — "upload new" or "choose from media library"; alt-text field inline (required before save if empty, warning severity).
- **Block tree controls** — drag-and-drop handle + accessible move-up/move-down buttons (keyboard alternative, NFR-303); nesting depth > 3 disabled with German error message.
- **Undo/redo stack** — client-side, max 20 entries, covers in-place edits and add/move/delete; cleared on page leave.
- **Autosave indicator** — "Saving… / Saved / Error — retry" states, 60 s interval + on-change debounce.
- **Confirm dialogs** — for delete page, delete-in-use media, permanent purge warnings.
- **Toast/notification area** — success and error messages, German, aria-live="polite".

### 3.3 Form fields (selected)

| Form | Field | Rules |
|---|---|---|
| Login | Email | required, valid format |
| Login | Password | required; min 12 chars, complexity + breach-list check on set (not on login) |
| Onboarding (Entwickler) | Tenant name, legal entity | required |
| Onboarding | Domain or URL path | required; unique; validated against existing tenants |
| Onboarding | Widget allow-list | multi-select from developer-defined registry; at least one |
| Onboarding | First Redakteur email | required, valid format → invite link (A-8) |
| Media upload | File | required; jpg/png/webp/pdf; ≤ 20 MB; scanned; filename sanitized |
| Media rename | Filename | required; max 200 chars; no path separators |
| Page create | Title, path | both required; path unique within tenant, must start with `/` |
| Publish | — | no fields; explicit button; disabled while unsaved changes exist ("erst speichern") |

### 3.4 UI states
Every screen defines: **loading** (skeleton or spinner + disabled actions), **empty** (German
explanatory text + primary action, e.g. "Noch keine Seiten — Seite erstellen"), **error**
(explanation + retry, user input preserved), **success** (toast + state update), **disabled**
(visible but inert with tooltip), **permission-denied** (403 page in German, no resource details —
for tenant-scoped resources respond 404 to avoid existence leaks, see §7). Editor canvas additionally
defines **offline/unreachable** (banner, queued autosave retried on reconnect).

### 3.5 User actions
Create page · edit text/image in place · add/move/delete/reorder block · save draft (explicit +
auto) · publish / unpublish · delete page → trash · restore from trash · upload/rename/delete media ·
view usage · undo/redo · (Entwickler) restore version, view audit log, export archive, onboard tenant.
All actions keyboard-reachable; core workflow (login → edit → add widget → save → publish) must be
completable with keyboard only (NFR-303, AC-16).

### 3.6 Accessibility basics
- Semantic HTML in all default widgets and templates (NFR-302 gate: failing widget blocked from production allow-list).
- Visible focus indicator on every interactive element; ≥ 4.5:1 text contrast; alt-text field present for every image.
- Editor canvas exposes block structure via ARIA (list/tree semantics); move-up/move-down buttons have accessible names.
- Error messages bound to fields via `aria-describedby`; toasts via `aria-live`.
- Automated axe scan on every default template/widget in CI; manual keyboard + screen-reader spot check on 5 pages per tenant before go-live (AC-7).

---

## 4. Backend Requirements

### 4.1 Services (logical)
- **Auth service** — session lifecycle, password policy, TOTP enrollment/verification, login rate limiting.
- **Tenant service** — tenant CRUD (Entwickler only), domain/path assignment, widget allow-list management.
- **Content service** — page CRUD, draft save/auto-save, version records, publish/unpublish, trash/restore, history restore.
- **Media service** — upload handling, type/size validation, metadata, usage-reference index, delete.
- **Audit service** — append-only writes for publish events and admin actions with before/after values.
- **Export service** — full archive build (pages JSON incl. layout tree, media binaries, tenant config) and documented re-import into a clean instance.
- **Observability service** — liveness/readiness endpoints, per-route metrics, correlation IDs.

### 4.2 Business rules (plain language → become tasks/tests)

| # | Rule (plain language) | Requirement |
|---|---|---|
| BR-B-1 | Every read or write of tenant-owned data must be filtered by the session's tenant ID **in the query itself**, never only hidden in the UI. Applies to pages, drafts, versions, media, allow-lists, trash. | FR-103, P-1, AC-6 |
| BR-B-2 | A Redakteur's session carries exactly one tenant; there is no endpoint that switches it. Membership in a second tenant requires a second account. | BR-2, P-2 |
| BR-B-3 | Draft, preview, trash, and unpublished states must never be reachable on public routes — not by direct URL, API path, RSS, sitemap, or CDN cache. | BR-3 |
| BR-B-4 | Only published content is served on public routes; the editing view *is* the preview (same renderer, draft content, draft badge). No second preview mode. | FR-402 |
| BR-B-5 | Publish is atomic: a visitor sees either the complete previous or complete new version — never a mix. Implemented as a single database transaction + post-commit CDN purge. | FR-403 |
| BR-B-6 | Publishing requires an explicit authenticated action; no auto-, scheduled-, or timeout-publishing exists. | FR-404, BR-10 |
| BR-B-7 | Exactly one draft and one published version per page are live; a rolling history of the last 20 published versions is kept, older ones pruned by the worker; only Entwickler can restore from history. | FR-405 |
| BR-B-8 | Every publish/unpublish records actor, UTC timestamp, page ID, resulting version ID; retained ≥ 12 months; Entwickler-viewable. | FR-406 |
| BR-B-9 | Every change to user accounts, tenant configuration, and widget allow-lists records actor, UTC timestamp, before/after values; retained ≥ 12 months; Entwickler-view/exportable. | NFR-108 |
| BR-B-10 | Deleted pages land in trash, restorable 30 days, then purged permanently at the next worker cycle. Purge is logged (not restorable after). | FR-104 |
| BR-B-11 | A widget may only be placed if it is (a) in the developer registry and (b) on this tenant's allow-list. Nesting deeper than 3 levels is rejected with a German error message. | FR-202, FR-204, BR-4 |
| BR-B-12 | A widget that fails the automated accessibility scan must not be deployable to the production allow-list (CI gate). | NFR-302 |
| BR-B-13 | Only Entwickler accounts may exist with MFA mandatory; Redakteur MFA is supported and enableable per tenant, off by default. | NFR-103 |
| BR-B-14 | Sessions expire after 30 minutes of inactivity and on logout; expiry invalidates server-side, not just client-side. | NFR-104 |
| BR-B-15 | Editor account data export (JSON) and account deletion (personal data removed ≤ 30 days; audit entries kept with actor replaced by opaque ID) are available on request. | NFR-201 |
| BR-B-16 | Public routes set no cookies other than a documented strictly-essential list (currently: none); no visitor identifiers in URLs or logs. | NFR-202 |
| BR-B-17 | Export produces one archive containing all pages (JSON with layout tree + widget params), all media files (original format), and tenant configuration; a re-import into a clean instance reproduces counts and trees (AC-18). | NFR-504 |
| BR-B-18 | Tenant onboarding is a documented Entwickler procedure: create tenant → assign domain/path → enable allow-list → create first Redakteur. No self-service. | FR-105, BR-5 |

### 4.3 Authorization rules
- **Default deny.** Every endpoint declares its required role and tenant scope; middleware enforces before handler runs.
- Redakteur: all content/media operations **within own tenant only**; no version-restore, no audit access, no user/tenant/allow-list management, no cross-tenant reads (404, see §7).
- Entwickler: everything, including cross-tenant (audited via P-3); widget code changes happen via code deployment, not API.
- Public visitor: published pages and their static assets only.
- Automated **isolation test suite** generated over every tenant-scoped endpoint (CRUD on pages, media, drafts, previews, trash, allow-lists): Redakteur of tenant A must receive 404/403 and never data for tenant B resources — zero failing cases (AC-6). Runs in CI on every merge.

### 4.4 Validation
- All input validated server-side (schema validation at the API boundary); client validation is UX-only, never trusted.
- File uploads: MIME sniffing + extension + size (≤ 20 MB); stored with sanitized names; served with `Content-Disposition` appropriate per type; PDFs rendered inline only after type confirmation.
- Page paths: unique per tenant, normalized, no `..`, no reserved prefixes (`/admin`, `/api`).
- Widget parameters: validated against the widget's developer-defined schema; unknown keys rejected.

### 4.5 Jobs (background worker)
| Job | Schedule | Behavior |
|---|---|---|
| Trash purge | daily | Permanently delete trash entries older than 30 days; write purge log entry |
| Publish-history prune | daily | Keep newest 20 versions per page; delete older (already counted by publish events) |
| Backup verification | daily (AWS Backup) + quarterly manual full restore drill (documented, AC-10) | RTO/RPO recorded |
| Audit-log integrity check | weekly | Verify append-only tables' row counts vs. metrics; alert on anomalies |
| Export archive build | on demand (Entwickler) | Async build, signed S3 URL, 24 h expiry |

### 4.6 Integrations
- **CloudFront cache invalidation:** invoked post-commit on publish/unpublish/restore; failure → retry ×3 with backoff, then alert (stale page risk, NFR-502 alert channel); the DB remains source of truth.
- **Breached-password screening:** offline list (k-anonymity range query to HIBP API or vendored list); never sends full passwords anywhere.
- **Uptime monitoring:** external, read-only, hits public canary page + `/api/healthz` (public subset); no credentials.

---

## 5. Database Requirements

> Single Aurora PostgreSQL cluster; **every tenant-owned table carries `tenant_id NOT NULL`** and all
> queries are tenant-filtered at the data-access layer (BR-B-1). Media binaries in S3, not in DB.

### 5.1 Identity & type contract (decision D-1)

- **Storage:** `uuid` primary keys (`gen_random_uuid()`); no natural or sequential keys in the API.
- **API contract:** every ID is a **string** in JSON — clients never learn the storage type.
- **Data-access layer:** normalizes to the adapter's native type at one boundary (single mapper), so a
  dev-time adapter with numeric IDs cannot leak into business logic.
- **Why:** the prototype produced a whole class of failures here (B-3): relationship writes with string IDs
  are rejected by numeric-ID adapters, and the error only appears at the persistence layer — after the
  business validation said "OK". One normalizing boundary converts a late runtime error into a typed contract.
- **Rule:** business code never derives IDs from request path/params for relationship writes; it uses the
  already-loaded document's ID.

**Entity: Tenant**
- Purpose: One fund organization = one public website (BR-1).
- Fields: `id` (uuid, pk), `name` (required), `legal_entity` (required), `domain` or `url_path` (required, unique), `status` (active | suspended), `settings` (jsonb: locale=de, feature flags e.g. `mfa_for_editors`), `created_at`, `updated_at`.
- Relationships: has many Users, Pages, Media, WidgetAllowlistEntries, PublishEvents, AuditLogs.
- Constraints: `domain/url_path` unique globally; one row per fund.
- Indexes: unique on `domain/url_path`; btree on `status`.

**Entity: User**
- Purpose: Editor or developer account, bound to exactly one tenant (BR-2) — except Entwickler, who may belong to platform scope (`tenant_id` nullable only for Entwickler).
- Fields: `id`, `tenant_id` (nullable for Entwickler), `role` (redakteur | entwickler), `email` (unique globally), `password_hash` (argon2id), `totp_secret` (encrypted, nullable), `totp_enabled`, `locale` (=de), `personal_data_state` (active | export_requested | deletion_scheduled), `created_at`, `updated_at`, `last_login_at`.
- Relationships: belongs to Tenant (Redakteur); produces PublishEvents, AuditLogs (actor).
- Constraints: unique `email`; Redakteur requires `tenant_id NOT NULL`; password policy checked at write (≥ 12 chars, complexity, breach list).
- Indexes: unique `email`; btree on `(tenant_id, role)`.

**Entity: Session**
- Purpose: Server-side revocable sessions (NFR-104).
- Fields: `id` (opaque token hash, pk), `user_id`, `tenant_id` (snapshot at login), `created_at`, `last_seen_at`, `expires_at` (= last_seen + 30 min), `ip_hash`, `user_agent_hash`.
- Constraints: expired sessions rejected and purged by worker; token never logged or placed in URLs.
- Indexes: btree on `expires_at` (purge), `user_id`.

**Entity: Page**
- Purpose: A page within one tenant, holding the current draft and pointer to current published version.
- Fields: `id`, `tenant_id`, `title` (required), `path` (required, unique per tenant), `status` (draft_only | published | has_draft), `draft` (jsonb: layout tree + widget params — max nesting depth 3), `draft_saved_at`, `published_version_id` (nullable fk), `deleted_at` (nullable → trash), `created_at`, `updated_at`.
- Relationships: belongs to Tenant; has many PageVersions; has one current draft (inline jsonb); references Media via ids inside layout tree (usage index derived).
- Constraints: `path` unique per tenant, normalized, reserved prefixes blocked; `draft` nesting depth ≤ 3 validated on write.
- Indexes: unique `(tenant_id, path)`; btree `(tenant_id, status)`; partial index on `deleted_at IS NOT NULL` (trash view).

**Entity: PageVersion** (publish history, max 20 per page)
- Purpose: Immutable snapshot of a published version; restorable by Entwickler (FR-405).
- Fields: `id`, `tenant_id`, `page_id`, `version_number`, `content` (jsonb snapshot), `published_by` (user id), `published_at`, `restored_from_version_id` (nullable).
- Constraints: immutable after insert (no UPDATE/DELETE grants before prune); unique `(page_id, version_number)`.
- Indexes: btree `(page_id, version_number DESC)`; btree `published_at`.

**Entity: Media**
- Purpose: Tenant media asset metadata; bytes in S3.
- Fields: `id`, `tenant_id`, `filename`, `s3_key`, `mime_type`, `size_bytes`, `alt_text`, `uploaded_by`, `usage_index` (jsonb list of `[page_id, block_path]` maintained on save), `created_at`.
- Constraints: mime in {jpg,png,webp,pdf}; size ≤ 20 MB; filename sanitized, unique per tenant.
- Indexes: btree `(tenant_id, filename)`; GIN on `usage_index` (usage lookups).

**Entity: WidgetAllowlistEntry**
- Purpose: Which developer-registered widgets a tenant may use (FR-204).
- Fields: `id`, `tenant_id`, `widget_key`, `version` (semver of widget registry), `enabled_at`, `disabled_at` (nullable).
- Constraints: unique `(tenant_id, widget_key)` active entry.
- Indexes: unique partial index on active entries.

**Entity: PublishEvent** (append-only audit of publishes)
- Purpose: FR-406 record.
- Fields: `id`, `tenant_id`, `page_id`, `version_id`, `version_number`, `action` (publish | unpublish | restore), `actor_user_id`, `actor_opaque_id` (for post-deletion anonymization, NFR-201), `occurred_at` (UTC).
- Retention: ≥ 12 months (prune only after); append-only (no UPDATE/DELETE before retention expiry).
- Indexes: btree `(tenant_id, occurred_at DESC)`; btree `page_id`.

**Entity: AuditLog** (append-only admin audit)
- Purpose: NFR-108 record for user-account, tenant-config, and allow-list changes with before/after.
- Fields: `id`, `tenant_id` (nullable for platform-scope), `entity_type`, `entity_id`, `action`, `before` (jsonb), `after` (jsonb), `actor_user_id`, `actor_opaque_id`, `occurred_at` (UTC).
- Retention: ≥ 12 months; append-only.
- Indexes: btree `(tenant_id, occurred_at DESC)`; btree `(entity_type, entity_id)`.

**Entity: ExportJob**
- Purpose: Track on-demand full exports (NFR-504).
- Fields: `id`, `tenant_id` (or platform-wide), `state` (queued | running | done | failed), `s3_key`, `expires_at` (24 h), `requested_by`, `created_at`, `finished_at`.

**Retention & deletion rules (cross-cutting):**
- Trash: 30 days → permanent purge (logged).
- PageVersion: keep newest 20 per page.
- PublishEvent/AuditLog: ≥ 12 months; actor anonymized (opaque ID) after account deletion.
- Sessions: purged on expiry + daily sweep.
- Media: soft-delete grace 30 days (recoverable with page references), then S3 object deleted via lifecycle policy after reference check.
- Backups: daily, 30-day retention, encrypted at rest (KMS), restore drill before go-live and annually (NFR-107, AC-10).

---

## 6. API Requirements

> Conventions: JSON over HTTPS; session cookie (HttpOnly, Secure, SameSite=Lax) + CSRF token for
> mutations; all responses carry `X-Correlation-Id`; errors follow RFC 7807-style `type/title/status/detail`
> with **safe German messages**; **tenant-scoped resources respond 404 (not 403) for foreign-tenant
> access to avoid existence leaks** (AC-6 accepts 403/404; 404 chosen). Timestamps UTC ISO-8601.
> Prefix `/api/v1`. *(Payload auto-generates CRUD; custom endpoints cover lifecycle behaviors.)*

### Auth
| Method & path | Purpose | Auth | Request | Success | Errors |
|---|---|---|---|---|---|
| `POST /api/v1/auth/login` | Sign in | public | email, password | 200 + session cookie + CSRF token + user object (role, tenant) | 400 validation, 401 bad credentials (generic), 429 rate-limited |
| `POST /api/v1/auth/mfa/verify` | TOTP step | pending-MFA session | totp_code | 200 + full session | 401 invalid code, 429 |
| `POST /api/v1/auth/logout` | End session | signed-in | — | 204 | 401 |
| `POST /api/v1/auth/mfa/enroll` | Start TOTP enrollment | signed-in | — | 200 + secret + otpauth URI | 401, 409 if already enabled |
| `POST /api/v1/auth/mfa/confirm` | Activate TOTP | signed-in | totp_code | 200 | 401 |

### Pages (tenant-scoped; Redakteur+)
| Method & path | Purpose | Auth | Request | Success | Errors |
|---|---|---|---|---|---|
| `GET /api/v1/pages` | List own-tenant pages | Redakteur/Entwickler | query: status, q | 200 + array | 401 |
| `POST /api/v1/pages` | Create page | Redakteur/Entwickler | title, path, template_id (blank default) | 201 + page | 400, 409 path exists, 404 foreign template |
| `GET /api/v1/pages/{id}` | Get page w/ draft | own tenant | — | 200 + page incl. draft tree | 404 (not-found **or** foreign) |
| `PATCH /api/v1/pages/{id}` | Save draft (explicit or auto-save) | own tenant | draft tree (depth ≤ 3), title | 200 + saved page (`draft_saved_at`) | 400 nesting/validation, 404, 409 stale draft (conflict warning, OQ-TS-5) |
| `DELETE /api/v1/pages/{id}` | Move to trash | own tenant | — | 204 | 404 |
| `POST /api/v1/pages/{id}/publish` | Atomic publish | own tenant | — | 200 + `version_id`, `published_at` | 400 nothing-to-publish/invalid draft, 404, 500 (draft intact) |
| `DELETE /api/v1/pages/{id}/publish` | Unpublish | own tenant | — | 200 | 404 |
| `GET /api/v1/pages/{id}/versions` | Publish history (≤ 20) | Entwickler | — | 200 + array | 403 (Redakteur), 404 |
| `POST /api/v1/pages/{id}/versions/{vid}/restore` | Restore version (atomic, audited) | Entwickler | — | 200 + new version id | 404, 409 |
| `GET /api/v1/trash` | List trashed pages | Redakteur/Entwickler | — | 200 + array with `days_remaining` | 401 |
| `POST /api/v1/trash/{id}/restore` | Restore from trash | own tenant | — | 200 + page | 404, 410 purged |

### Media (tenant-scoped; Redakteur+)
| Method & path | Purpose | Auth | Request | Success | Errors |
|---|---|---|---|---|---|
| `GET /api/v1/media` | List assets | Redakteur/Entwickler | query: q, type | 200 + array | 401 |
| `POST /api/v1/media` | Upload | Redakteur/Entwickler | multipart file (jpg/png/webp/pdf ≤ 20 MB), alt_text | 201 + media | 400 type/size, 413 too large, 422 scan failure |
| `PATCH /api/v1/media/{id}` | Rename / set alt text | own tenant | filename?, alt_text? | 200 | 400, 404 |
| `GET /api/v1/media/{id}/usage` | Usage references | own tenant | — | 200 + `[{page_id, title, path}]` | 404 |
| `DELETE /api/v1/media/{id}` | Delete (blocked/warned if in use) | own tenant | query: `force` | 204 or 409 with usage list | 404, 409 in-use |

### Users, tenant, allow-list, audit (Entwickler)
| Method & path | Purpose | Auth | Request | Success | Errors |
|---|---|---|---|---|---|
| `POST /api/v1/tenants` | Onboard tenant | Entwickler | name, legal_entity, domain/url_path, allow_list[], first_editor{email} | 201 + tenant (+ invite link, A-8) | 400, 409 domain taken |
| `PATCH /api/v1/tenants/{id}` | Tenant config | Entwickler | settings (e.g. `mfa_for_editors`) | 200 | 404 |
| `PUT /api/v1/tenants/{id}/allow-list` | Replace allow-list | Entwickler | widget_keys[] | 200 | 400 unknown widget key, 404 |
| `POST /api/v1/tenants/{id}/users` | Create editor account | Entwickler | email, role | 201 + invite link | 400, 409 |
| `GET /api/v1/tenants/{id}/audit-log` | View audit entries | Entwickler | query: entity_type, from, to | 200 + array | 403, 404 |
| `GET /api/v1/tenants/{id}/audit-log.csv` | Export CSV | Entwickler | filters | 200 CSV | 403 |
| `POST /api/v1/exports` | Request full export | Entwickler | tenant_id? (absent = platform) | 202 + job id | 403 |
| `GET /api/v1/exports/{id}` | Job status / signed URL | Entwickler | — | 200 + state, url (done, 24 h) | 404 |

### Account data protection (Redakteur self-service, NFR-201)
| Method & path | Purpose | Auth | Success | Errors |
|---|---|---|---|---|
| `GET /api/v1/account/export` | One-click JSON export of own data | self | 200 + JSON | 401 |
| `DELETE /api/v1/account` | Request deletion (≤ 30 days; audits anonymized) | self | 202 | 401 |

### Public routes (no auth, CDN-cached)
| Method & path | Purpose | Behavior |
|---|---|---|
| `GET /{tenant-path}/…` | Published page | SSR from published version only; CDN-cached; **never** serves draft/trash/unpublished (BR-3); cache purged on publish |
| `GET /api/healthz` | Liveness + readiness | 200 minimal JSON; no internals |

---

## 7. Security Requirements

| Area | Requirement |
|---|---|
| **Transport** | TLS 1.2+ (1.3 preferred); HTTP→HTTPS redirect; HSTS ≥ 6 months max-age; cert via ACM (NFR-101). |
| **Encryption at rest** | Aurora, S3, backups KMS-encrypted (AES-256 equivalent) (NFR-102). TOTP secrets and PII fields additionally application-level encrypted. |
| **Authentication** | Passwords ≥ 12 chars + complexity + breach-list; argon2id hashing; MFA (TOTP) mandatory for Entwickler, optional per-tenant for Redakteur (NFR-103). |
| **Sessions** | Server-side records; 30-min inactivity expiry; logout invalidates server-side; cookie HttpOnly+Secure+SameSite; tokens never in URLs/logs (NFR-104). |
| **Authorization** | Default-deny middleware; tenant scoping in the data-access layer, not UI (P-1); foreign-tenant access returns **404 with no data** (existence-leak safe); automated isolation suite in CI, zero failures (AC-6). |
| **OWASP Top 10 (2021)** | S1/S2: schema validation server-side, ORM parameterization only, no raw SQL from input. A01: default-deny + tenant scoping. A02: rotating session secrets, no JWT in localStorage. A03: no template injection surfaces (server renders structured trees, not user HTML). A04: misconfig scan in CI (S3 public access blocked, WAF on, debug off in prod). A05: pinned deps + SBOM + audit in CI. A06: error handling per §9 (no stack traces). A07: TOTP + breach list + rate limiting. A08/A09/A10: CI DAST + pre-go-live external pen test, **no unresolved High/Critical** (NFR-105, AC-8). |
| **Input validation** | Server-side schema validation on every endpoint; file-type sniffing; path normalization; widget params validated against developer schemas. |
| **Sensitive data** | No secrets/tokens/PII in URLs or logs (log allow-list fields only, NFR-204); passwords never plain; backups encrypted; export archives signed-URL + 24 h expiry. |
| **Secrets management** | AWS Secrets Manager / SSM only; never in source, images, or client bundles; rotation procedure documented; frontend receives zero secrets by design. |
| **Safe errors** | Public/API errors are generic German messages + correlation ID; details only in server logs (§9). |
| **Privacy by design** | No visitor tracking/cookies beyond documented essential list (none in MVP) (NFR-202); DPA with AWS before first personal data (NFR-203); GDPR export/delete with audit anonymization (NFR-201). |
| **Supply chain** | Pinned lockfile, npm audit + license check in CI, SBOM artifact per release. |
| **Infrastructure** | WAF in front of CDN; security groups least-privilege; DB not publicly reachable; no SSH bastion (ECS exec, audited). |

---

## 8. Performance Requirements

| Metric | Target | Source |
|---|---|---|
| Public LCP (pilot home + 1 representative page) | ≤ 2.5 s at p75, Lighthouse mobile/4G, 3-run median, uncached **and** cached | NFR-401, AC-9 |
| CDN cache hit ratio (public pages) | ≥ 90 % over 30 days; EU POPs only | NFR-402 |
| Public availability | ≥ 99.9 %/month, external 1-min probes from ≥ 2 EU vantage points; maintenance outside 08:00–17:00 CET or announced ≥ 5 business days | NFR-403 |
| Editor: text edit / widget add / move visible | ≤ 500 ms at p95 (no reload) | FR-303, AC-15 |
| Editor: auto-save, explicit save, publish, open page (≤ 50 widgets), upload ≤ 5 MB | ≤ 2 s at p95 | NFR-404 |
| Load test | 20 tenants (100 pages, 500 assets each) + 50 concurrent editors (mixed edit/save/publish) + 500 concurrent visitors — all above targets met | NFR-601 |
| Deploy | Rolling/blue-green, zero public downtime (no interruption > 30 s per external monitor) | NFR-503, AC-17 |
| Rollback | Single documented procedure, ≤ 10 min execution | NFR-501 |

**Expected scale (for capacity reasoning):** ≤ 25 tenants × ≤ 100 pages × ≤ 500 assets ≈ 5 000 pages / 12 500 assets — small data; the bottleneck is public traffic and CDN behavior, not database size. Instance sizing targets the load test with 2× headroom; autoscaling on CPU + request latency.

**Known limits (accepted for this version):**
- No real-time collaborative editing; concurrent edits on the same page → last-write-wins with 409 conflict warning (OQ-TS-5).
- Publish visibility depends on CDN purge propagation (typically seconds; alert if purge fails after 3 retries).
- Export archive build is async and may take minutes for large tenants.

---

## 9. Error Handling Requirements

| Situation | Expected behavior |
|---|---|
| Missing/invalid input | 400 with per-field German messages; client keeps user input on screen; nothing written. |
| Not signed in / expired session (30 min idle) | 401; editor UI shows re-login overlay **without losing the draft** (draft persists server-side from last auto-save); public routes unaffected. |
| No permission (wrong role) | 403 with safe generic German message; action logged to AuditLog. |
| Foreign-tenant resource access | **404** (never 403, never data) — existence-leak safe; counted in isolation metrics (AC-6). |
| Stale draft (two editors saved) | 409 with conflict notice; UI offers "reload latest / overwrite" (OQ-TS-5 default: warn + last-write-wins). |
| Publish with invalid draft | 400 with actionable German message; **draft intact, nothing published** (atomicity BR-B-5). |
| Publish internal failure | 500 generic message + correlation ID; transaction rolled back (previous version stays live); retry safe (idempotent per explicit action); alert if error rate > 1 %/5 min. |
| **Transaction not active / handle not threaded** | **Fail closed:** 500 with correlation ID and **no partial write**. The unit of work must be proven active by a failure-injection test in CI (second statement fails → nothing persisted). A "successful" publish with a silently inactive transaction is the worst possible outcome and must be treated as a defect, not an edge case. |
| **Serialization/lock conflict on write** | Concurrent publish of the same page → **409**; infrastructure-level lock timeout → **503 + Retry-After**. Never a silent partial commit, never a lost update. |
| Upload: wrong type / > 20 MB / scan failure | 400 / 413 / 422 with German explanation; previous image preserved (Flow C). |
| Media delete while in use | 409 with usage list; `force` parameter required for override (Entwickler-assisted). |
| Trash restore after purge | 410 with clear "unrecoverable" message. |
| CDN purge failure after publish | Retry ×3 backoff → page publishes (DB is truth) but alert fires; ops runbook: manual purge. |
| DB unavailable | Readiness probe fails → traffic drains; editor shows "Wartung/Erreichbarkeitsfehler" banner, autosave queued client-side, retried on reconnect; public pages continue from CDN cache (stale-while-error acceptable ≤ backup age). |
| S3 unavailable (upload) | 503 German temporary-failure message; editor input preserved; retry. |
| Unexpected server error | 500 generic German message + correlation ID; stack trace + context to logs only; never to client. |
| Background job failure (purge/prune) | Job logs + metric + alert; idempotent next cycle; never blocks user actions. |
| Rate limiting (login/MFA) | 429 + retry-after; lockout notification via audit log (no email in MVP, A-8). |

**Logging rules:** structured JSON, correlation ID per request propagated to all logs; allow-listed
fields only (no secrets, no tokens, no member PII — NFR-204); publish/admin events additionally in
append-only audit tables; retention of app logs ≥ 30 days, audit tables ≥ 12 months.

---

## 10. Open Questions

| # | Question | Owner | Blocks implementation? |
|---|---|---|---|
| OQ-TS-1 | **Stack sign-off:** Payload CMS v3 + Puck + Next.js + Aurora Postgres (A-1) validated against FR-301…304 (in-place editing ≤ 500 ms, parity) and FR-103/P-1 isolation at the data-access layer? | Architect + Entwickler | **Yes** — before any code; spike: embed Puck, achieve AC-15 measurement, prove tenant-scoped queries |
| OQ-TS-2 | **Annex A (Scrivito parity checklist)** derived from Scrivito docs — gates FR-304/AC-2 and widget registry scope | Product owner | **Yes** — before widget registry freeze. **Status 21.10.2026:** angelegt (`docs/annex-a-scrivito-parity.md`); A-01 (Tab-Navigation) verifiziert, Rest offen |
| OQ-TS-3 | **Concurrent editing policy:** is last-write-wins + 409 warning acceptable (assumed in §9), or is optimistic locking with merge required? | Product owner | **Yes** — affects content model (Page.draft versioning) |
| OQ-TS-4 | **Undecided MVP features** (PRD §7): contact forms, site search, news/events, custom domains, password-reset self-service — in or out? | Product owner | **Yes** — scope boundary; forms/search affect content model + WCAG scope |
| OQ-TS-5 | **Editor browser matrix** (A-3) confirmed? Needed to test FR-303/NFR-303. | Product owner | No — needed before test plan sign-off |
| OQ-TS-6 | **Pilot fund** selected; ≥ 5 editors available; domain/DNS cutover plan (incl. accepted URL breakage, no redirects)? | Product owner + pilot fund | No — needed before go-live planning |
| OQ-TS-7 | **Cost baseline €** for BR-9/AC-11 (affects instance sizing headroom only, not architecture) | Management | No |
| OQ-TS-8 | **Missing draft-technical-spec** from a previous session was not found — if recovered, diff against this v1 before sign-off | Author | No — but before review sign-off |
| OQ-TS-9 | **Phase-2 readiness check** (FR-601/AC-12): confirm auth model supports future federated identity and per-member audit logging without re-platforming — architecture review artifact, not MVP code | Architect | No — needed before Phase 2 gate |

---

*Change log: v1 (2026-10-20) — initial spec from requirements v3 + prd v1; provenance gap re: missing draft noted in header.*
