# Engineering Intent Document

> Status: **Draft v2** — derived from `docs/idea.md` and the clarification session of 2026-10-20;
> revised same day: **content migration removed from MVP scope** (focus: content creation with
> intuitive in-place editor UI).
> The following source documents do not exist yet and are listed as open items:
> `users.md`, `business-need.md`, `constraints.md`, `requirements.md`, `risks.md`.

---

## 1. Problem Statement

German public pension funds (Versorgungswerke, e.g. Versorgungswerk der Berliner Ärzte,
Apothekerversorgung Berlin, Tierärzteversorgung Thüringen) publish and maintain their public
websites with **Scrivito**. Scrivito provides the in-place visual editing experience their
editors need, but the product is expensive and the vendor is not trusted. The organization
must replace Scrivito with a solution that is **at least equal in editing UX** and lower in
cost.

Beyond the CMS replacement, the funds have a longer-term need: a **secure member portal**
where insured persons can log in and view their personal fund data, pension calculations,
and personal documents. This is deferred to a later phase, but the CMS platform must be
multi-tenant from day one, because it will serve **5–20 separate fund organizations** in
its first year — each with strictly isolated content and editors.

**Consequence of doing nothing:** continued high licensing cost, dependence on a distrusted
vendor, and no path toward the member portal on a modern, self-controlled stack.

---

## 2. Users

| Role | Description | Needs |
|---|---|---|
| **Public visitor** | Anyone visiting a fund's website | Read content; WCAG-conformant access |
| **Redakteur** (editor) | Selected staff per fund (e.g. Fachbereich employees) | Click-and-edit in place, add/move/delete widgets, draft → preview → publish; **sees and edits only their own fund's content** |
| **Entwickler** (developer) | Software developers of the platform team | Build widgets; act as system administrators (no separate admin role) |
| **Mitglied** (member) *(Phase 2 — portal)* | Insured persons / relatives of a fund | Federated login, view own fund data & calculations (from legacy systems), personal documents |

---

## 3. Goals

| # | Goal | Rationale |
|---|---|---|
| G1 | Replace Scrivito with an at-least-equal in-place visual editing experience | Core reason for the project |
| G2 | Serve 5–20 fund tenants on one platform with strict isolation | Business model and trust requirement of separate public-law organizations |
| G3 | Reduce license cost below the Scrivito baseline (target amount TBD) | Financial driver |
| G4 | ~~Migrate all existing content from Scrivito automatically~~ — **deferred (v2)**: out of MVP scope; re-activated when migration returns | No manual re-entry was the original rationale; MVP now relies on editors creating content directly |
| G5 | Keep the architecture open for the Phase 2 member portal (federated auth, audit logging, legacy-system APIs) | Avoid a rewrite later |
| G6 | Meet GDPR and WCAG accessibility obligations for public websites | Legal obligations of public-law bodies |

---

## 4. Core Capabilities (MVP)

1. **Multi-tenant website CMS** — create a new page from scratch per independent fund website.
2. **Layout system** — build two-column layouts and nest components (widgets).
3. **In-place visual editing** — edit text and images directly in the live preview.
4. **Content lifecycle** — save a draft, preview it, publish it.
5. **Strict tenant isolation** — changes on one fund's site never affect or expose another fund's site (data, editorial access, config).
6. ~~Automated Scrivito migration~~ — **removed in v2: out of scope for MVP**. The MVP covers content
   creation with the intuitive in-place editor only; editors build pages themselves. Migration
   (full content import, per-site cutover with parallel run) is deferred to a later phase.

---

## 5. Out of Scope

| Area | Status |
|---|---|
| SEO & redirects (meta tags, sitemaps, redirect management) | Out of scope for MVP |
| Billing / subscriptions / payment processing | Out of scope — fund contracts are handled externally |
| Own pension / contribution calculation | Out of scope — calculations stay in each fund's legacy systems |
| **Member portal** (login, fund data, documents) | **Not MVP** — Phase 2; architecture must not block it |
| Multi-language (i18n) | **Fully out of scope** (v2) — German only; content model does **not** need to be i18n-ready |
| **Automated Scrivito content migration** (import, cutover, parallel run) | **Out of scope for MVP** (v2) — editors create/maintain content themselves; migration returns as a separate requirements annex later |
| Separate admin role / admin UI for non-technical admins | Out of scope — developers administer |

---

## 6. Constraints

| Constraint | Description |
|---|---|
| **Hosting** | Managed cloud on AWS |
| **Tech stack** | Payload CMS + Puck Editor; team is greenfield on both |
| **Tenancy** | 5–20 separate fund organizations in year one; strict isolation required |
| **Compliance** | GDPR; WCAG accessibility for public sites |
| **Security** | "Highest security standard" for member data (portal phase); must be made measurable (e.g. BSI-IT-Grundschutz alignment, penetration-test gate, audit logging, MFA-readiness) |
| **Data sources (Phase 2)** | Member data is fetched via API from each fund's legacy systems; the platform never owns or computes it |
| **Identity (Phase 2)** | Federated authentication using the funds' existing identities; MFA-capable |
| **Language** | German for content and CMS UI; no i18n requirement of any kind (v2) |
| **Administration** | Developers are the admins; no dedicated admin role |

---

## 7. Risks

| # | Risk | Impact | Mitigation |
|---|---|---|---|
| R1 | **Feature-parity checklist does not exist yet** — "at least as good as Scrivito" cannot be verified against a concrete list | High | Derive the checklist from Scrivito's documented feature set before finalizing requirements |
| R2 | ~~Parallel run + one-time cutover per site~~ — **closed (v2)**: migration is out of MVP scope; reopen with the migration requirements annex | (was High) |
| R3 | **"Highest security standard" is not measurable** — vague security expectations invite surprises in the portal phase | High | Define measurable security requirements (BSI alignment, pen-test gate, audit logging) before portal phase begins |
| R4 | **Greenfield Payload + Puck** — team has no production experience; learning curve may threaten the "at least equal" goal | Medium | Timebox a learning spike; build the riskiest UX (in-place editing) first; keep parity checklist as the spike's acceptance target |
| R5 | **Cost target below Scrivito is not quantified** | Medium | Agree a concrete budget number with stakeholders |
| R6 | **Tenant onboarding** (manual vs. productized self-service) undecided | Medium | Assume manual onboarding for MVP with 5–20 funds; revisit above ~20 funds |
| R7 | **Legacy-system API quality varies per fund** (Phase 2) | Medium | Assess integration feasibility per fund before committing to portal timelines |

---

## 8. Success Criteria

| # | Criterion | Measurement |
|---|---|---|
| S1 | In-place visual editing works and is the decisive UX criterion | Editors can click content in the preview, edit it in place, and see the result immediately |
| S2 | Editor satisfaction ≥ Scrivito | Structured trial with Redakteure of at least one pilot fund; satisfaction score ≥ Scrivito baseline |
| S3 | Feature parity with Scrivito | Checklist derived from Scrivito docs; every item either implemented or explicitly accepted as out of scope |
| S4 | Cost reduced | Annual platform cost (hosting + licenses + maintenance) below the agreed Scrivito-cost target (amount TBD) |
| S5 | ~~Migration is complete and safe~~ — **deferred (v2)**: no migration in MVP | (was: migrated content verified against Scrivito source; cutover without data loss) |
| S6 | Tenant isolation holds | Redakteure of one fund can neither see nor modify any content of another fund; verified by test |
| S7 | Accessibility | Migrated public websites conform to WCAG 2.1 AA (audited or tool-verified) |
| S8 | Portal readiness | Architecture review confirms Phase 2 (federated auth, audit logging, legacy APIs) can be added without re-platforming |

---

## 9. Open Items

1. Concrete cost target (S4) — TBD with stakeholders.
2. Feature-parity checklist from Scrivito docs (R1) — open task before requirements are final.
3. Measurable security requirements for the portal phase (R3).
4. Tenant onboarding model (R6).
5. Source documents referenced by the pipeline but not yet written: `users.md`, `business-need.md`,
   `constraints.md`, `requirements.md`, `risks.md`.

---

## 10. Next Steps

1. ~~Problem Statement schärfen~~ — done (incorporated here and in `idea.md`).
2. ~~Engineering Intent Document (`intent.md`)~~ — done (this document).
3. **Requirements** (`docs/requirements.md`) — functional/non-functional requirements, business
   rules, permissions, constraints, acceptance criteria. Blocked by open items 2 and 3.
4. PRD, Personas/Use Cases, Technical Spec, Architecture, Tests, Implementation.
