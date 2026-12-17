# Software Requirements

> Status: **Draft v3** — derived from `docs/intent.md` (2026-10-20).
> **v2 changes:** Content migration (former FR-5xx) out of scope; i18n fully out of scope.
> **v3 changes:** Review pass — vague/untestable wording replaced with measurable statements;
> conflicts resolved (isolation model, MFA, MVP audit logging, preview semantics, tool-neutrality
> exception for AWS); AC-9 split; new IDs FR-205, NFR-108, NFR-405, AC-15…AC-17.
> Traceability: requirements reference intent goals (G1–G6) and success criteria (S1–S8).
> This document is **technology-neutral for the application stack** (see C-8); the hosting
> platform AWS is a decided business constraint (C-1). ⚠️ marks items still blocking sign-off.

---

## 1. Functional Requirements

### 1.1 Multi-tenant website management (serves G2, C-3)

| ID | Requirement |
|---|---|
| FR-101 | The system shall host **5–20 independent fund websites ("tenants")** concurrently in year one; capacity shall extend to **at least 25 tenants** (see NFR-601). |
| FR-102 | A **Redakteur or Entwickler** shall be able to create a new page from scratch within their own tenant, choosing from a developer-defined set of page templates (a blank template shall always exist). |
| FR-103 | Each tenant shall have its own pages, media assets, widgets configuration, and user assignments. **Tenant isolation shall be enforced at the data-access layer**: every read/write operation shall be scoped by tenant identifier server-side. *(Verification: AC-6. Physical separation of data stores is an architecture decision, not a requirement — resolves prior conflict with FR-101/C-8.)* |
| FR-104 | A Redakteur or Entwickler shall be able to delete a page within their own tenant. Deleted pages shall be **recoverable for 30 calendar days** via a trash view; after 30 days they are permanently removed at the next cleanup cycle. |
| FR-105 | A Entwickler shall be able to onboard a new tenant by performing, via documented steps: (a) create tenant record, (b) assign initial domain/URL path, (c) enable developer-defined widget allow-list (FR-204), (d) create the first Redakteur account. Total manual effort shall be documented; no self-service onboarding is required. |

### 1.2 Layout & widget system (serves G1)

| ID | Requirement |
|---|---|
| FR-201 | A Redakteur shall be able to compose a page using a **two-column layout** (left/right, each column independently filled), plus a full-width single-column region. |
| FR-202 | A Redakteur shall be able to **nest widgets inside containers** (columns, cards, accordions) to a **maximum depth of 3 levels**. The system shall prevent deeper nesting with a clear error message. |
| FR-203 | A Redakteur shall be able to **add, reorder, and delete widgets** on a page without developer assistance: reorder via drag-and-drop **and** via accessible move-up/move-down controls (keyboard alternative, serves NFR-303). |
| FR-204 | The set of available widgets shall be **defined and versioned by developers** (in code). A **per-tenant allow-list** shall control which widgets each tenant's editors can use. |
| FR-205 | A Redakteur shall be able to **undo/redo the last 20 editing actions** within an editing session (in-place edits, add/move/delete widget). |

### 1.3 In-place visual editing (serves G1, S1 — decisive UX criterion)

| ID | Requirement |
|---|---|
| FR-301 | In the editing view, a Redakteur shall be able to **click on any text block rendered on the page and edit its content in place** (the editable element becomes an input surface at its rendered position; no separate form page). |
| FR-302 | A Redakteur shall be able to **replace an existing image by clicking it in the editing view** (upload a new file or pick from the tenant's media library) and to edit the image's alt text inline. |
| FR-303 | The editing view shall show changes **without a full page reload and within 500 ms** of the editor action, for text edits and widget add/move/delete. *(Measurement: AC-15.)* |
| FR-304 | ⚠️ The editing experience shall satisfy **every item on the Scrivito feature-parity checklist** (open item R1). Checklist **angelegt** in `docs/annex-a-scrivito-parity.md` (21.10.2026); erster verifizierter Befund: **Tab-Navigation** (`ul`/`li`) → Widget `TabNavigation`, kein Architekturkonflikt (A-01). |
| FR-305 | A Redakteur shall be able to **edit the tenant's media library**: upload (jpg, png, webp, pdf; max. 20 MB per file), rename, delete, and see where an asset is used (usage references). |

### 1.4 Content lifecycle (serves G1)

| ID | Requirement |
|---|---|
| FR-401 | A Redakteur shall be able to **save a draft** of a page at any time; drafts are **auto-saved every 60 s** while editing (explicit save also available). |
| FR-402 | **Single preview semantics** *(resolves prior ambiguity FR-301/FR-402)*: the in-place editing view **is** the draft preview — it renders the page with the same renderer, layout, and widgets as the public site, but with unpublished draft content and non-published elements (e.g. draft badge) visible. No second preview mode exists. |
| FR-403 | A Redakteur shall be able to **publish** a saved draft. On publish, draft content becomes the live public content **atomically** (visitors see either the complete old or complete new version, never a partial state). |
| FR-404 | Publishing shall require a **separate, explicit action** distinct from saving. There shall be no automatic publishing, no scheduled publishing, and no publish-on-timeout behavior in MVP. |
| FR-405 | The system shall keep **exactly one draft and one published version per page**, plus a **publish history of the last 20 published versions per page**, each restorable by a Entwickler. |
| FR-406 | The system shall record for every publish and unpublish event: **acting user, timestamp (UTC), page ID, and resulting version ID**. Record shall be retained ≥ 12 months and viewable by Entwickler. |

### 1.5 Content migration — **OUT OF SCOPE (v2)**

> Formerly FR-501…FR-506. Automated Scrivito content migration is deferred and not part of the MVP.
> The MVP focuses on **content creation with the intuitive in-place editor UI**: editors build and
> maintain pages themselves in the new system. The ID range FR-5xx is reserved for a future
> migration requirements annex. See C-9 and `intent.md` §5.

### 1.6 Phase 2 preparation (not MVP functionality — serves G5, S8)

| ID | Requirement |
|---|---|
| FR-601 | The system shall **not** implement the member portal in MVP. Before Phase 2 development starts, an **architecture review** shall be performed and its findings documented, covering: (a) how federated authentication plugs into the existing auth model, (b) how per-member audit logging can be added, (c) how read-only legacy-system API data can be displayed without the platform storing it. Each item must conclude "addable without re-platforming" or list concrete remediation costs. *(Verification: AC-12.)* |

---

## 2. Non-Functional Requirements

### 2.1 Security

| ID | Requirement |
|---|---|
| NFR-101 | All browser↔system traffic shall use **TLS 1.2 or higher** (TLS 1.3 preferred); HTTP shall redirect to HTTPS; HSTS shall be enabled with ≥ 6 months max-age. |
| NFR-102 | All persistent data (database, media/object storage, backups) shall be **encrypted at rest using AES-256 or the cloud provider's equivalent managed encryption**; keys managed by the cloud provider's KMS or equivalent. |
| NFR-103 | Editor authentication: (a) **passwords ≥ 12 characters** with complexity check and breach-list screening; (b) **MFA (TOTP) shall be supported and mandatory for Entwickler accounts** in MVP; (c) MFA for Redakteur accounts shall be **technically supported and enableable per tenant**, but not mandatory in MVP. |
| NFR-104 | Sessions shall **expire after 30 min of inactivity** and on explicit logout (server-side token invalidation); session tokens shall be HttpOnly + Secure + SameSite; credentials and tokens shall never appear in URLs, query strings, or application logs. |
| NFR-105 | The system shall mitigate the **OWASP Top 10 (2021)**; verification by (a) automated DAST scan and (b) an external or independent **penetration test before first go-live**, with **no unresolved findings of severity High or Critical** at go-live. |
| NFR-106 | ⚠️ For the portal phase, a **measurable security baseline** shall be defined and agreed before Phase 2 development starts (open item R3; candidates: BSI-IT-Grundschutz alignment, pen-test gate, audit logging of every access to member data). |
| NFR-107 | **Backups:** all content, media, and configuration shall be backed up **at least once every 24 h** with **30-day retention**; backups shall be encrypted at rest (NFR-102). A **full restore into a clean environment** shall be performed and documented **at least once before first go-live** and at least **annually** thereafter. |
| NFR-108 | The system shall maintain an **administrative audit log** (MVP scope, closes prior gap between P-3 and portal-only NFR-106): every change to **user accounts, tenant configuration, and widget allow-lists** shall be recorded with actor, timestamp (UTC), and before/after values; retained ≥ 12 months; viewable/exportable by Entwickler only. |

### 2.2 Data protection (GDPR)

| ID | Requirement |
|---|---|
| NFR-201 | For editor accounts (personal data: name, email), the system shall provide a **one-click export of that person's account data** (JSON) and an **account deletion function** that removes personal data within 30 days while preserving FR-406/NFR-108 audit entries in anonymized form (actor replaced by opaque ID). |
| NFR-202 | The public websites shall run **without visitor tracking, visitor accounts, or visitor cookies** in MVP; the only cookies set for public visitors shall be technically required ones (list documented); performance measurement uses **synthetic tooling only** (resolves measurement vs. no-tracking tension with NFR-401). |
| NFR-203 | A **Data Processing Agreement (DPA)** shall be signed with the hosting provider and with any sub-processor processing personal data; DPA references shall be documented before first personal data is stored. |
| NFR-204 | Application and infrastructure logs shall **not contain secrets, session tokens, or personal data of members**; log fields shall be allow-listed. Applies from MVP (future-proofs Phase 2 audit logging). |

### 2.3 Accessibility (WCAG)

| ID | Requirement |
|---|---|
| NFR-301 | All **publicly served pages** (all default widgets, default layouts, default theme) shall conform to **WCAG 2.1 Level AA**; conformance measured with (a) automated scan (axe or equivalent) on every default template and widget, (b) manual keyboard + screen-reader spot check on 5 representative pages per tenant before go-live. |
| NFR-302 | Every widget shipped by developers shall pass an **accessibility definition of done**: semantic HTML, full keyboard operability, visible focus indicator, ≥ 4.5:1 text contrast, alt-text field present for images. A widget failing the automated scan shall be **blocked from the production allow-list**. |
| NFR-303 | **Editor UI (MVP, best-effort — decision recorded, closes open item 5):** not a hard WCAG gate, but the **core editing workflow (login → edit text → add widget → save → publish) shall be completable using keyboard only** (verification: AC-16). Minor visual-focus imperfections are accepted. |

### 2.4 Performance & availability

| ID | Requirement |
|---|---|
| NFR-401 | The **home page and one representative content page** of the pilot site shall reach **Largest Contentful Paint ≤ 2.5 s at the 75th percentile**, measured with synthetic throttling (Lighthouse or equivalent, "Mobile" preset with 4G network throttling, 3 consecutive runs median). Measured on uncached first load **and** cached repeat load. |
| NFR-402 | Public pages shall be served from **CDN/edge infrastructure with all edge points of presence in the EU**; cache hit ratio for public pages shall be ≥ 90 % over 30 days (measured at CDN). |
| NFR-403 | Public website availability shall be **≥ 99.9 % per calendar month**, measured by external uptime monitoring (1-min intervals, from ≥ 2 EU probes); planned maintenance shall avoid German business hours (08:00–17:00 CET) or be announced ≥ 5 business days in advance to the affected fund. |
| NFR-404 | In the editing view, the following interactions shall complete **within 2 s at the 95th percentile**: auto-save, explicit save, publish, opening a page for editing (up to 50 widgets), uploading an image ≤ 5 MB. |

### 2.5 Operability & maintainability

| ID | Requirement |
|---|---|
| NFR-501 | Infrastructure and application configuration shall be **fully defined as code** (no "preferred" — mandatory) in a version-controlled repository; **every deployment shall be reproducible from the repository alone** and **rollback to the previous version shall be a single documented command/procedure** (≤ 10 min execution). |
| NFR-502 | The system shall expose: (a) a **health-check endpoint** (liveness + readiness), (b) **error-rate and latency metrics** per route, (c) structured logs with request correlation IDs. Alerts shall fire on: uptime probe failure, error rate > 1 % over 5 min, p95 latency > 5 s over 5 min. |
| NFR-503 | Deployments shall be performed **without public-website downtime** (rolling or blue-green); verified by AC-17. |
| NFR-504 | The system shall provide a **full export function**: all pages (structured content, e.g. JSON incl. layout tree and widget parameters), all media files (original format), and all tenant configuration, downloadable as a single archive; **a re-import of this archive into a clean instance shall be documented and demonstrated** (lock-in protection). |

### 2.6 Scalability

| ID | Requirement |
|---|---|
| NFR-601 | The platform shall pass a **load test with 20 provisioned tenants** (each: 100 pages, 500 media assets) and **50 concurrent Redakteure** (mixed edit/save/publish workload) meeting NFR-404 targets, and **500 concurrent public visitors** meeting NFR-401 targets. This test replaces the previous untestable "without architectural change" wording. |

---

## 3. Business Rules

| ID | Rule |
|---|---|
| BR-1 | A **tenant = one fund organization = one public website**. Content, media, pages, widget allow-lists, and editor accounts belong to exactly one tenant. |
| BR-2 | An editor is **bound to exactly one tenant**; no cross-tenant editor role exists in MVP. A person working for two funds needs one account per tenant. |
| BR-3 | Only **published** content is visible to public visitors. Drafts, previews, trash, and unpublished pages shall never be publicly accessible — including via direct URL, API, RSS, or search. *(Verification: AC-6 includes draft-exposure checks.)* |
| BR-4 | Only **developers** may create or modify widget implementations; editors may only place, reorder, delete, and configure widgets from their tenant's allow-list. |
| BR-5 | Developers act as **system administrators**; there is no admin UI for non-technical administrators in MVP; all admin actions go through developer tooling and are captured per NFR-108. |
| BR-6 | *(Deferred — out of MVP scope, see §1.5.)* Migration cutover rules. |
| BR-7 | *(Deferred — out of MVP scope, see §1.5.)* Parallel-run rules. |
| BR-8 | Member personal data (fund balances, calculations, documents) **never enters the CMS**; in Phase 2 the platform displays such data read-only and stores no calculations of its own. |
| BR-9 | Annual total platform cost (hosting + licenses + maintenance + implementation amortization) shall stay **below the current annual Scrivito cost**; ⚠️ concrete € target to be agreed (open item 3). *(Verification: AC-11.)* |
| BR-10 | A **Redakteur may publish without approval** in MVP (no review/workflow step); introducing an approval workflow is explicitly not required and would be a scope change. |

---

## 4. Permissions (Role / Capability Matrix)

| Capability | Public visitor | Redakteur (own tenant) | Entwickler (= admin) | Mitglied (Phase 2) |
|---|---|---|---|---|
| Read published pages | ✅ | ✅ | ✅ | — (own data only, Phase 2) |
| View draft / editing view | ❌ | ✅ (own tenant only) | ✅ | ❌ |
| Edit text/images in place | ❌ | ✅ (own tenant only) | ✅ | ❌ |
| Add / move / delete widgets | ❌ | ✅ (own tenant only) | ✅ | ❌ |
| Undo/redo (own session) | ❌ | ✅ | ✅ | ❌ |
| Save draft / auto-save | ❌ | ✅ (own tenant only) | ✅ | ❌ |
| Publish / unpublish | ❌ | ✅ (own tenant only) | ✅ | ❌ |
| Create / delete pages (trash) | ❌ | ✅ (own tenant only) | ✅ | ❌ |
| Upload / manage media (own tenant) | ❌ | ✅ (own tenant only) | ✅ | ❌ |
| Restore published version (history) | ❌ | ❌ | ✅ | ❌ |
| Create / edit widget code | ❌ | ❌ | ✅ | ❌ |
| Manage users / tenant config / widget allow-list | ❌ | ❌ | ✅ | ❌ |
| Onboard a tenant | ❌ | ❌ | ✅ | ❌ |
| View audit + publish logs | ❌ | ❌ | ✅ | ❌ |
| Access data of *another* tenant | ❌ | ❌ | ✅ | ❌ |
| View own fund data & documents | ❌ | ❌ | ❌ | ✅ (Phase 2, via legacy API) |

**Enforcement rules:**
- **P-1:** Tenant isolation shall be enforced **server-side at the data-access layer** (every query scoped by tenant ID) — not only hidden in the UI. *(Verification: AC-6 — automated test suite covers every tenant-scoped API endpoint.)*
- **P-2:** A Redakteur session shall be **bound to exactly one tenant**; there is no tenant switcher. Membership in a second tenant requires a second account (BR-2).
- **P-3:** Entwickler access to tenant data shall be **captured in the administrative audit log** (NFR-108) for all configuration and account actions; content edits by developers are recorded via FR-406 on publish. *(Resolves prior gap where auditability pointed only at portal-phase NFR-106.)*

---

## 5. Constraints

| ID | Constraint |
|---|---|
| C-1 | Hosting on **managed cloud, AWS** (region: EU, e.g. eu-central-1). *(Declared business decision; exception to the application-stack neutrality of C-8.)* |
| C-2 | Compliance with **GDPR** and **WCAG 2.1 AA** for all public websites (public-law bodies). |
| C-3 | **5–20 separate fund organizations** in year one; strict tenant isolation (BR-1, BR-2, P-1). |
| C-4 | Content and CMS UI in **German**; no i18n requirements (neither content nor UI) — v2. |
| C-5 | **Developers are the administrators**; no dedicated admin role or admin UI (BR-5). |
| C-6 | Member data (Phase 2) comes from **each fund's existing legacy systems via API**; the platform owns no pension data (BR-8). |
| C-7 | Member identity (Phase 2) is **federated** (funds' existing identities), MFA-capable. |
| C-8 | **Application-stack technology selection (CMS/editor/database) is intentionally deferred**; this document is tool-neutral for the application stack. Payload CMS + Puck Editor (from `idea.md`) remain candidates to be validated against these requirements in the architecture step. |
| C-9 | **MVP scope is content creation only** (intuitive in-place editing). Automated Scrivito migration is deferred (v2); editors create/maintain content themselves in the new system for the MVP. |

---

## 6. Acceptance Criteria

### 6.1 MVP go-live (per tenant site)

| ID | Acceptance criterion | Derived from |
|---|---|---|
| AC-1 | A Redakteur of the pilot fund completes **unaided**: log in → open page → click a text block → edit in place → see change in ≤ 500 ms → add a widget → move it → save draft → publish → verify the change live as a public visitor. No developer involvement; no page reloads except final public verification. | FR-301…303, FR-203, FR-401, FR-403, S1 |
| AC-2 | Every item on the Scrivito parity checklist (`docs/annex-a-scrivito-parity.md`, in Arbeit) is **implemented or formally accepted as out of scope** with stakeholder sign-off. | FR-304, S3 |
| AC-3 | An editor builds a page with a **two-column layout containing ≥ 3 widgets, including one nested widget** (depth ≥ 2); the page renders for a public visitor **identically to the editing view** (screenshot comparison, ignoring draft badge). | FR-201…203, FR-402 |
| AC-4 | *Deferred (migration out of scope — see §1.5).* | — |
| AC-5 | *Deferred (migration out of scope — see §1.5).* | — |
| AC-6 | An **automated isolation test suite** covering every tenant-scoped API endpoint (CRUD on pages, media, drafts, previews, trash, allow-lists) confirms that a Redakteur of fund A receives **403/404 (never data)** for all fund B resources — including direct URL access to draft, preview, and trash states. Zero failing cases. | BR-2, BR-3, P-1, S6 |
| AC-7 | The pilot site's **public pages pass a WCAG 2.1 AA audit**: automated scan (axe or equivalent) with **zero critical/serious violations** across all default templates and widgets, plus a documented manual keyboard + screen-reader spot check on 5 pages. | NFR-301, NFR-302, S7 |
| AC-8 | An external/independent **penetration test** report exists for the platform with **no unresolved findings of severity High or Critical**; medium findings have agreed remediation dates. | NFR-105 |
| AC-9 | **LCP ≤ 2.5 s at p75** on the pilot site's home page and one representative content page, per the measurement method in NFR-401, confirmed in 3 consecutive measurement runs. | NFR-401 |
| AC-10 | A **full backup restore** into a clean environment is executed and documented (RTO/RPO values recorded); content, media, and configuration verified present. | NFR-107 |
| AC-11 | **Annual platform cost** (hosting + licenses + maintenance + amortized implementation) is documented in a one-page cost sheet and **below the agreed Scrivito baseline** (€ figure pending, open item 3). | BR-9, S4 |
| AC-12 | **Architecture review report** for Phase 2 readiness exists, answering FR-601 (a)–(c) each with "addable without re-platforming" or a costed remediation list; signed off by a Entwickler and a stakeholder. | FR-601, S8 |
| AC-13 | The **measurable security baseline** for the portal (open item R3) is defined, agreed with stakeholders, and traceable to NFR-106. | NFR-106, R3 |
| AC-14 | A **structured survey** (5-point Likert, ≥ 5 defined tasks incl. AC-1's workflow) is completed by **≥ 5 Redakteure of ≥ 1 pilot fund**; the **mean score for "editing is at least as easy as in Scrivito" is ≥ 4.0**, and no single task has a mean < 3.0. | S2 |
| AC-15 | Instrumented test: **text edit, widget add, widget move each reflect in the editing view in ≤ 500 ms** at p95 (20 repeated actions each, local test env with production-like data volume). | FR-303 |
| AC-16 | A tester completes the **core workflow (login → edit text → add widget → save → publish) using keyboard only**, with no more than 2 assists documented; findings feed NFR-303 best-effort aim. | NFR-303 |
| AC-17 | A **deployment with zero public-website downtime** is performed during business hours; external uptime monitor shows no interruption > 30 s. | NFR-503 |
| AC-18 | The **full export function** (NFR-504) is executed on a populated staging tenant and the archive **re-imported into a clean instance**; page count, layout trees, and media file counts match the source (documented comparison). | NFR-504 |

### 6.2 Portal-readiness gate (before Phase 2 development starts)

*(AC-12, AC-13 listed above in §6.1 as they gate Phase 2, not MVP go-live.)*

### 6.3 Post-trial

*(AC-14 listed above — runs after MVP go-live with pilot fund editors.)*

---

## 7. Open Items Blocking Final Sign-off

| # | Item | Blocks |
|---|---|---|
| 1 | ⚠️ **Annex A: Scrivito feature-parity checklist** — **angelegt** (`docs/annex-a-scrivito-parity.md`, 21.10.2026), noch nicht vollständig. Erster Befund A-01: Tab-Navigation (`ul`/`li`) → Widget `TabNavigation`. | FR-304, AC-2 |
| 2 | ⚠️ **Measurable security baseline** for the portal phase | NFR-106, AC-13 |
| 3 | **Concrete cost target** (annual € figure vs. current Scrivito cost) | BR-9, AC-11 |
| 4 | ~~Parallel-run consistency rule~~ — removed in v2 (migration out of scope) | (was FR-503, BR-7) |
| 5 | ~~Accessibility scope for editor UI~~ — **decided in v3**: best-effort, keyboard-completable core workflow (NFR-303, AC-16) | — |

---

## 8. Change Log

| Version | Date | Changes |
|---|---|---|
| v1 | 2026-10-20 | Initial draft from intent.md |
| v2 | 2026-10-20 | Migration (FR-5xx) out of scope; i18n fully out of scope; NFR-602 removed |
| v3 | 2026-10-20 | Review pass: conflicts resolved (isolation model FR-103, MFA NFR-103, MVP audit NFR-108/P-3, preview semantics FR-402, tool-neutrality exception C-1); vague wording made measurable (FR-104, FR-202, FR-205, FR-303, FR-401, FR-403, NFR-101/102/104/107, NFR-201/202/301/302/303, NFR-401/402/403/404, NFR-501/502/503/504, NFR-601); new FR-305, BR-10; AC-9 split, AC-14 made measurable, AC-15…AC-18 added; open item 5 closed |
