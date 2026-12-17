# Product Requirements Document (PRD)

**Product name:** PayloadPuck *(working title — multi-tenant CMS platform for German public fund organizations / Versorgungswerke)*

> Status: **Draft v2** — derived from `docs/requirements.md` (Draft v3, 2026-10-20) and `docs/idea.md`.
> Application-stack technology selection is intentionally deferred (C-8); Payload CMS + Puck Editor remain candidates to be validated in the architecture step.

**Changelog v1 → v2**

| # | Change | Reason |
|---|---|---|
| C-1 | Personas normalized to the agreed 5-column table (`Name/Role`, `Goal`, `Frustration`, `Main use cases`, `Success condition`). | One format, comparable at a glance; the key-value layout hid the frustration/goal pairing. |
| C-2 | **Entscheider (economic buyer)** added as 4th persona. | The product is bought, not only used. Without this persona, cost (BR-9/AC-11) and procurement objections have no owner in the document. |
| C-3 | **DPO demoted from persona to stakeholder** + US-014 marked as a stakeholder story. | A DPO is not a daily user of the product; modelling them as a persona inflated their weight and diluted the three real user journeys. Their requirements stay binding via NFR-201…NFR-204. |
| C-4 | Open question „stack validation" annotated with the prototype evidence. | Avoids re-litigating a question that has been tested (see `docs/prototype-report-10-20-2026.md`); parity checklist remains open. |

> Review points from the PRD review that are **not** reflected here are listed in the review thread; this
> document is the single source of truth from now on (v1 is superseded, not archived separately).

---

## 1. Product summary

PayloadPuck is a multi-tenant website content management platform for German public fund organizations (Versorgungswerke, e.g. Versorgungswerk der Berliner Ärzte). In Phase 1 (MVP), it replaces the expensive Scrivito CMS with a self-hosted, AWS-based platform on which 5–20 fund organizations each run their own independent public website. Fund editors ("Redakteure") build and maintain pages using an in-place visual editor: they click directly on rendered page content, edit text and images where they appear, compose two-column layouts with nestable widgets, and save drafts and publish through an explicit, atomic publish step. Strict tenant isolation guarantees that no fund can ever see or change another fund's content, and public pages must be WCAG 2.1 AA-conformant, fast (LCP ≤ 2.5 s), and served exclusively from EU edge infrastructure. A later Phase 2 (out of MVP scope) will add a read-only member portal; the MVP architecture must not block it.

## 2. Problem statement

Scrivito delivers the intuitive in-place editing experience that fund editors rely on, but the vendor and product are unsatisfactory and the licensing is expensive — the annual cost must come down (BR-9). At the same time, funds cannot simply accept a worse editor: editing ease is the decisive criterion, because non-technical fund staff must be able to maintain their public websites without developer assistance. There is no drop-in open-source equivalent that combines multi-tenancy, in-place visual editing, strict data isolation (required for public-law bodies under GDPR), and WCAG 2.1 AA accessibility. Solving this matters because the affected organizations are public-law bodies with elevated compliance obligations (GDPR, accessibility law) and limited budgets, and because a working platform is the mandatory foundation for the planned Phase 2 member portal.

## 3. Product goal

This product helps **editors and administrators of German public fund organizations (Versorgungswerke)** **create, maintain, and publish their fund's website content at least as easily as with Scrivito — without developer assistance and at lower annual cost**.

## 4. Success metrics

- **Editor satisfaction ≥ Scrivito:** mean score ≥ 4.0 (5-point Likert) for "editing is at least as easy as in Scrivito", from ≥ 5 editors of ≥ 1 pilot fund; no single task mean < 3.0 (AC-14).
- **Editing performance:** text edits, widget add, and widget move reflect in the editing view within ≤ 500 ms at p95; save/publish/open-page complete within ≤ 2 s at p95 (FR-303, NFR-404, AC-15).
- **Public site quality:** LCP ≤ 2.5 s at p75, availability ≥ 99.9 %/month, WCAG 2.1 AA with zero critical/serious automated violations (NFR-401, NFR-403, AC-7, AC-9).
- **Cost:** annual platform cost below the agreed Scrivito baseline (€ figure pending, open item 3; BR-9, AC-11).

## 5. Primary users

| Name or role | Goal | Frustration | Main use cases | Success condition |
|---|---|---|---|---|
| **Redakteur** — content editor at a fund (non-technical staff member) | Keep the fund's own website current: change text, images, and layout quickly, without asking anyone for help | Every small content change currently needs a developer; editing happens in clunky back-office forms instead of directly on the page | Edit text and images in place; add, reorder, nest blocks; create and delete pages; save drafts; publish; manage media; undo mistakes | Logs in, edits a page, adds a block, saves and publishes on her own — and sees the change live immediately |
| **Entwickler** — developer who also administers the platform (no separate admin role) | Provide new content blocks, onboard new fund websites, keep the platform secure, stable, and affordable | Error-prone manual operations, admin actions nobody can trace afterwards, lock-in to an expensive vendor | Build and release widgets; onboard a tenant (domain, block list, first editor); restore a published version; inspect who changed or published what; deploy without downtime; verify backups and exports | A new fund goes live via the documented steps; updates ship without public downtime; a backup can be fully restored |
| **Public visitor** — member of the public visiting a fund's website | Find official information from his fund quickly | Slow, inaccessible, or broken pages; unfinished or wrong content | Read published pages on phone, tablet, or desktop; navigate to the relevant information | Pages load fast, work with keyboard and screen reader, and never show unfinished content or another fund's data |
| **Entscheider** — economic buyer (management/board of the fund; does not edit content) | Run the fund's website at a predictable annual cost below Scrivito, without building up own IT operations | Opaque vendor pricing, dependency on a single supplier, compliance risk he cannot verify himself | Compare cost and effort against Scrivito; approve the pilot; ask for evidence on availability, accessibility, and GDPR | Annual cost below the Scrivito baseline (AC-11), no open compliance findings at go-live, availability ≥ 99.9 %/month |

**Stakeholders (not personas — no daily product use):**
- **Data protection officer (DPO):** binding constraints via NFR-201…NFR-204 (no visitor tracking, export/deletion, EU hosting); consumes evidence, does not operate the product. See US-014.
- **Phase-2 Mitglied:** fund member with a login for personal data — explicitly outside the MVP (FR-601, BR-8).

## 6. Feature scope

In scope for this version (MVP — content creation only, C-9):

- **Multi-tenant hosting for 5–20 fund websites** (extensible to ≥ 25) with tenant isolation enforced server-side at the data-access layer — the core commercial offering (FR-101, FR-103, P-1).
- **Layout & widget system** (two-column + full-width layouts, nesting to depth 3, add/reorder/delete via drag-and-drop **and** keyboard controls, developer-versioned widgets with per-tenant allow-lists, undo/redo of last 20 actions) — editors must be able to build pages unaided (FR-201…FR-205).
- **In-place visual editing** (click-to-edit text, click-to-replace images with inline alt text, changes visible without reload within 500 ms, Scrivito feature-parity checklist) — the decisive UX criterion (FR-301…FR-304, S1).
- **Media library** (upload jpg/png/webp/pdf ≤ 20 MB, rename, delete, usage references) — required for day-one editorial work (FR-305).
- **Content lifecycle** (draft + auto-save every 60 s, explicit atomic publish, single preview semantics, exactly one draft + one published version plus 20-version publish history, publish/unpublish audit records) — safe, reversible publishing without partial states (FR-401…FR-406, BR-3, BR-10).
- **Developer-driven tenant onboarding** (documented manual steps; no self-service) — with only 5–20 tenants, manual onboarding is cheaper than building a productized flow (FR-105).
- **Security, GDPR, accessibility, performance, and operability NFRs** (TLS 1.2+, encryption at rest, MFA for Entwickler, OWASP Top 10 mitigation + pre-go-live pen test, backups with 30-day retention and documented restore, admin audit log, one-click account export/deletion, no visitor tracking/cookies, WCAG 2.1 AA for public pages, keyboard-completable core editing workflow, CDN in EU, IaC, health/metrics/logging, zero-downtime deploys, full export/re-import) — compliance obligations for public-law bodies and the platform's operational baseline (NFR-101…NFR-601).

## 7. Out of scope

Not included in this version:

- **Automated Scrivito content migration** (former FR-501…FR-506) — deferred (v2); editors build and maintain content themselves in the new system for the MVP (C-9, §1.5).
- **Member portal** (login, personal fund data, documents) — Phase 2 only; member data never enters the CMS (FR-601, BR-8). The MVP must merely not block it.
- **SEO & redirects** (meta tags, sitemaps, redirect management) — not required for MVP go-live (`idea.md` §7).
- **Billing/payment processing** — contracts with funds run externally (`idea.md` §7).
- **Own pension/contribution calculations** — remain in the funds' legacy systems (`idea.md` §7, BR-8).
- **i18n / multilingualism** (content and UI) — fully out of scope; German only (`idea.md` §7, C-4).
- **Approval/review workflow** — a Redakteur may publish without approval; an approval step would be a scope change (BR-10).
- **Scheduled or automatic publishing** — publishing is always a separate, explicit action (FR-404).
- **Self-service tenant onboarding and a non-technical admin UI** — developers are the administrators (FR-105, BR-5).
- **Visitor tracking/analytics cookies** — public sites run without visitor accounts or tracking; performance uses synthetic tooling only (NFR-202).
- **Cross-fund editing (one account editing multiple funds' websites)** — an editor is bound to **exactly one fund (tenant)**; a person working for two funds gets **one separate account per fund**, and there is **no tenant switcher** in the product (BR-2, P-2). *Rationale:* hard account-per-tenant binding keeps the isolation guarantee (AC-6: zero data leaks across tenants) simple to verify and the audit trail unambiguous — a session-level tenant switcher is the classic attack surface in multi-tenant CMSes. The accepted cost: a handful of people maintain two logins. *Revisit only with:* evidence of widespread multi-fund editors AND a design that preserves AC-6 semantics (e.g. federated identity with per-tenant accounts, not a switcher inside one session).

## 8. User stories

- **US-001:** As a Redakteur, I want to click on a text block on my fund's page and edit it directly in place, so that I can update content quickly without a developer or a separate back-office form.
- **US-002:** As a Redakteur, I want to compose pages from two-column layouts and nestable widgets (add, reorder via drag-and-drop **and** keyboard), so that I can build well-structured pages myself.
- **US-003:** As a Redakteur, I want to save a draft (with auto-save every 60 s) and publish it later via an explicit action, so that visitors only ever see content I have deliberately released.
- **US-004:** As a Redakteur, I want to replace an image by clicking it in the editing view and edit its alt text inline, so that pages stay visually and accessibly up to date.
- **US-005:** As a Redakteur, I want to undo/redo my last 20 editing actions, so that I can recover from mistakes without developer help.
- **US-006:** As a Redakteur, I want to upload and manage my fund's media assets (with usage references), so that I never delete an image that is still in use.
- **US-007:** As a Redakteur, I want to delete a page and find it in a trash view for 30 days, so that accidental deletions are recoverable.
- **US-008:** As an Entwickler, I want to onboard a new fund tenant via documented steps and assign it a domain/path, widget allow-list, and first editor account, so that new funds can go live predictably.
- **US-009:** As an Entwickler, I want to define and version widgets in code with a per-tenant allow-list, so that only accessibility- and quality-approved widgets reach production (NFR-302).
- **US-010:** As an Entwickler, I want to view audit logs (publish events, account/tenant/allow-list changes with before/after values), so that every administrative and publishing action is traceable for ≥ 12 months.
- **US-011:** As an Entwickler, I want to restore a page from the last 20 published versions, so that a bad publish can be rolled back quickly.
- **US-012:** As an Entwickler, I want a full export of all pages, media, and tenant configuration as one archive with a documented re-import, so that the fund is protected against vendor lock-in.
- **US-013:** As a public visitor, I want the published pages to load fast (LCP ≤ 2.5 s) and be WCAG 2.1 AA conformant, so that I can access my fund's information on any device without barriers.
- **US-014 (stakeholder: DPO):** As the fund's data-protection officer, I want public sites to run without visitor tracking/cookies and editor accounts to support one-click data export and deletion, so that we remain GDPR-compliant.

## 9. User flows

**Flow A — In-place edit and publish (core, US-001/US-003)**
- Start: Redakteur logs in (MFA if Entwickler) and opens a page of her own tenant in the editing view.
- Action: She clicks a text block, types a change; then adds a widget, moves it, and clicks "Save draft" and "Publish" as separate actions.
- System response: The editable element becomes an input surface at its rendered position; each change is reflected in ≤ 500 ms without page reload; auto-save runs every 60 s; publish atomically promotes the draft to live and records actor, UTC timestamp, page ID, and version ID.
- Success path: The change is immediately visible to public visitors; the publish history gains one entry.
- Failure path: A save/publish error is shown with a clear message; no partial state becomes public (atomic publish); the draft remains intact and the action can be retried; a session expired after 30 min inactivity forces re-login without data loss.

**Flow B — Page composition with nested widgets (US-002)**
- Start: Redakteur creates a new page in her tenant from a template (a blank template always exists).
- Action: She builds a two-column layout, adds widgets to each column, nests a widget inside a card (depth 2), and attempts a fourth nesting level.
- System response: The page renders in the editing view exactly as it will render publicly (FR-402); the attempt to nest beyond depth 3 is prevented with a clear error message.
- Success path: She saves and publishes; a public visitor sees a layout identical to the editing view (ignoring the draft badge).
- Failure path: Widget not on the tenant's allow-list is unavailable; a rendering error in a widget blocks the save with an actionable message rather than publishing broken content.

**Flow C — Image replacement (US-004)**
- Start: Redakteur clicks an image in the editing view.
- Action: She chooses "upload new file" or picks an asset from the tenant's media library and edits the alt text inline.
- System response: The new image is shown in place within ≤ 500 ms; the alt text is stored with the asset reference; upload rejects files > 20 MB or non-allowed types with a clear error.
- Success path: Draft now shows the new image; publish makes it live everywhere it is referenced.
- Failure path: Upload failure or oversize file → inline error, previous image preserved.

**Flow D — Recover from a bad publish (US-011)**
- Start: An Entwickler notices a published page shows wrong content.
- Action: She opens the page's publish history (last 20 versions) and restores an earlier version.
- System response: The selected version becomes the live content atomically; the restore is recorded in the publish/audit log.
- Success path: Public site shows the correct previous content within the availability/latency targets.
- Failure path: If the restore fails, the current version stays live and the error is logged and alerted (NFR-502).

**Flow E — Tenant onboarding (US-008)**
- Start: An Entwickler onboards a new fund.
- Action: Via documented steps: (a) create tenant record, (b) assign initial domain/URL path, (c) enable the tenant's widget allow-list, (d) create the first Redakteur account.
- System response: Each admin action is captured in the administrative audit log with actor, timestamp, and before/after values; the tenant's site becomes reachable on its domain.
- Success path: The new Redakteur can log in and edit only her own tenant's content (isolation test suite passes for the new tenant).
- Failure path: Conflicting domain/tenant data is rejected with validation errors; no half-configured tenant is exposed publicly.

## 10. Feature priorities

Must-have:
- Multi-tenant hosting with server-side data-access-layer isolation (FR-101, FR-103, P-1)
- Layout & widget system incl. nesting, keyboard reordering, per-tenant allow-list (FR-201…FR-204)
- In-place visual editing with ≤ 500 ms feedback (FR-301…FR-303)
- Content lifecycle: draft, auto-save, explicit atomic publish, single preview semantics (FR-401…FR-404)
- Media library incl. upload and usage references (FR-305)
- Security/GDPR/accessibility/performance/operability NFR baseline (NFR-101…NFR-504) — compliance gate for public-law bodies

Should-have:
- Undo/redo of last 20 actions (FR-205)
- Trash with 30-day recovery (FR-104)
- Publish history of 20 restorable versions + publish audit records (FR-405, FR-406)
- Administrative audit log for account/tenant/allow-list changes (NFR-108)
- Full export/re-import (NFR-504)
- Load test with 20 tenants / 50 editors / 500 visitors (NFR-601)

Could-have:
- Per-tenant enable-able MFA for Redakteur accounts (NFR-103c)
- Richer media usage-reference views (e.g. reverse navigation from asset to pages)
- Developer tooling niceties around tenant onboarding (FR-105 documentation is must; tooling is could-have)

Later:
- Member portal with federated auth and read-only legacy-API data (FR-601, BR-8 — Phase 2, gated by architecture review AC-12)
- Automated Scrivito content migration (reserved ID range FR-5xx)
- Approval/review workflow, scheduled publishing (explicit scope changes — BR-10, FR-404)
- Self-service tenant onboarding, admin UI for non-technical administrators (BR-5)
- SEO/redirects, billing, i18n

## 11. Open questions

- **Annex A: Scrivito feature-parity checklist** must be derived from Scrivito documentation before FR-304/AC-2 can be verified — what exactly is on it? (open item 1, blocking sign-off)
- **Measurable security baseline for the portal phase** (BSI-IT-Grundschutz? pen-test gate? audit of every member-data access?) — must be defined before Phase 2 starts (open item 2, NFR-106/AC-13).
- **Concrete cost target:** what is the annual € baseline of current Scrivito cost against which BR-9/AC-11 is measured? (open item 3)
- **Stack validation:** does Payload CMS + Puck Editor satisfy FR-301…FR-304 (in-place editing, ≤ 500 ms, parity checklist) and the isolation requirement FR-103/P-1, or is a different stack required? (C-8 — decision for the architecture step) — **Partially answered (2026-10-20):** a throwaway prototype verified tenant-scoped access (foreign tenant → 404, anonymous → 401), click-to-edit with measured save-confirmation latency, and atomic publish including a forced rollback; see `docs/prototype-report-10-20-2026.md`. **Still open:** the Annex A parity checklist, and whether the ≤ 500 ms feedback target (FR-303) holds at p95 on real editorial pages.
- **Domain model for multi-tenancy:** one database with tenant-scoped rows vs. separate data stores per tenant — deferred to architecture, but the PRD assumes data-access-layer scoping is verifiable either way (FR-103).
- **Pilot fund selection:** which fund is the pilot for AC-1, AC-9, AC-14 — and are ≥ 5 of its editors available for the post-trial survey?

## 12. Links to requirements

- Supports REQ-F-001 *(maps to FR-101…FR-105 — multi-tenant website management)*
- Supports REQ-F-002 *(maps to FR-201…FR-205 — layout & widget system)*
- Supports REQ-F-003 *(maps to FR-301…FR-305 — in-place visual editing & media)*
- Supports REQ-F-004 *(maps to FR-401…FR-406 — content lifecycle)*
- Supports REQ-NF-001 *(maps to NFR-101…NFR-108 — security)*
- Supports REQ-NF-002 *(maps to NFR-201…NFR-204 — GDPR)*
- Supports REQ-NF-003 *(maps to NFR-301…NFR-303 — accessibility)*
- Supports REQ-NF-004 *(maps to NFR-401…NFR-404 — performance & availability)*
- Supports REQ-NF-005 *(maps to NFR-501…NFR-504 — operability)*
- Supports REQ-NF-006 *(maps to NFR-601 — scalability)*
- Supports BR-001 *(BR-1 — tenant = one fund = one website)*
- Supports BR-003 *(BR-3 — only published content is publicly visible)*
- Supports BR-009 *(BR-9 — cost below Scrivito baseline)*
- Traceability: intent goals G1–G6 and success criteria S1–S8 (see `docs/intent.md`)
