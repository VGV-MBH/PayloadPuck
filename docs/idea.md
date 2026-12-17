# Idee: Scrivito Ersatz für Versorgungswerke

## 1. Ausgangslage & Problem

Scrivito (https://www.scrivito.com/) hat eine intuitive UI für Redakteure. Jedoch ist die Firma dahinter nicht gut und das Produkt ist teuer. Daher wollen wir davon wegkommen.

**Kernproblem (Kurzform):** Scrivito soll ersetzt werden mit einer mindestens gleichwertigen Lösung — erweitert um eine spätere Phase für eine sichere Mitglieder-Plattform der Versorgungswerke.

---

## 2. Idee

Wir wollen die intuitive Editor UI (für die Redakteure) ersetzen durch Payload CMS (https://payloadcms.com/) und Puck Editor (https://puckeditor.com/).

Die Gesamtvision ist eine **Multi-Tenant-Plattform für öffentliche deutsche Versorgungswerke** (z. B. Versorgungswerk der Berliner Ärzte, Apothekerversorgung Berlin, Tierärzteversorgung Thüringen):

- **Phase 1 (MVP):** Multi-Tenant-Website-CMS mit In-Place-Editing
- **Phase 2 (später):** Mitglieder-Portal mit Login, persönlichen Fonddaten und Dokumenten

**Leitsatz:** Die Lösung soll mindestens so gut sein wie Scrivito.

---

## 3. Ziele

| Ziel | Beschreibung |
|---|---|
| Intuitive Änderung des Inhalts möglich | Editors click directly on a website, edit text and images in place, rearrange sections and see the result immediately |
| Mindestens gleichwertig wie Scrivito | In-place visual editing ist das entscheidende Kriterium; Editor-Zufriedenheit nach Testphase ≥ Scrivito; Feature-Parity laut Checkliste (aus Scrivito-Doku abgeleitet) |
| Kosten senken | Lizenzkosten unter einem Zielbetrag (Betrag TBD) |
| Architektur für Portal-Phase vorbereiten | Phase 1 darf die spätere Mitglieder-Plattform (Federated Auth, Audit-Log, Legacy-APIs) nicht blockieren |

---

## 4. Nutzer & Rollen

| Rolle | Beschreibung | Darf |
|---|---|---|
| **User (alle)** | Öffentliche Besucher der Websites | Können lesen |
| **Redakteur** | Ausgewählte Nutzer je Versorgungswerk, z. B. Mitarbeiter des Fachbereichs | Können den Content **einerseits nur des eigenen Versorgungswerks** ändern, Position versetzen, Widgets hinzufügen/löschen, speichern, draften, previewen, publizieren |
| **Entwickler** | Software Entwickler | Erstellt die Widgets; übernimmt gleichzeitig Administration (keine separate Admin-Rolle) |
| **Mitglied** *(Phase 2 — Portal)* | Versicherte/Angehörige des Versorgungswerks | Federated Login, sieht eigene Fonddaten & Berechnungen (aus Legacy-Systemen), persönliche Dokumente |

---

## 5. Kernfunktionen (MVP)

1. Create a new page from scratch for each independent website (je Versorgungswerk).
2. Build a two-column layout and nest components.
3. Edit text and images directly in the preview.
4. Save a draft, preview it and publish it.
5. Make changes without affecting another website (Strikte Tenant-Isolation).
6. Vollständige automatisierte Migration aus Scrivito (Seiten, Medien, Layout-Struktur) mit Cutover je Website und Parallelbetrieb während der Übergangszeit.
7. Sites can be published automatically by setting up date-time (yyyy-mm-dd HH:MM), i.e. at a certain date-time that the editor has set prior, the site is published without the editor has to press a button at that time
8. Sites can be un-published automatically by setting up date-time (yyy-mm-dd HH:MM), i.e. at a certain date-time, the site will be automatically un-published without an editor clicking on any button.
9. Bilder können hochgeladen werden dabei kann zu jedem Bild ein Bildnachweis hinzugefügt werden. Für den Bildnachweis ist ein Name (verpflichtend) und Rechteinhaber (optional) erforderlich. Das Bild, das später auf der Seite sichtbar ist, hat unten links einen kleinen Link "Bildnachweis", der dezent ausgegraut ist. Wenn man darauf klickt, erscheint eine kleine Box in der ein Copyright-Symbol, Name und evtl. Rechteinhaber.

---

## 6. Sichtbarkeits- & Feed-Logik (entscheidend)

- Der Redakteur kann seine Änderung im Preview sofort sehen.
- Redakteure anderer Versorgungswerke können den Content der anderen Websites NICHT sehen oder verändern (Daten-, Redaktions- und Config-Isolation je Tenant).
- Mitglieder-Portal (Phase 2): Mitglieder sehen ausschließlich ihre eigenen Daten; nie Daten anderer Mitglieder oder anderer Werke.

---

## 7. Abgrenzung (Out of Scope)

| Bereich | Status |
|---|---|
| SEO & Redirects (Meta-Tags, Sitemaps, Redirect-Management) | Out of Scope für MVP |
| Abrechnung/Billing/Payment-Verarbeitung im System | Out of Scope — Verträge mit Werken laufen extern |
| Eigene Pensions-/Beitragsberechnung | Out of Scope — Berechnung bleibt in Legacy-Systemen der Werke |
| Mitglieder-Portal (Login, Fonddaten, Dokumente) | **Nicht MVP**, Phase 2 — aber architektonisch nicht blockieren |
| Mehrsprachigkeit (i18n) | **Vollständig Out of Scope** (v2) — nur Deutsch; Content-Modell muss NICHT i18n-ready sein |

---

## 8. Rahmenbedingungen & Constraints

| Constraint | Beschreibung |
|---|---|
| **Hosting** | AWS (verwaltete Cloud) |
| **Sicherheit** | „Höchster Sicherheitsstandard" — für die Portal-Phase messbar formulieren (z. B. BSI-IT-Grundschutz-Ausrichtung, Pen-Test-Gate, Audit-Logging, MFA-ready) |
| **Compliance** | DSGVO (GDPR) + Barrierefreiheit (WCAG) für öffentliche Websites; Audit-Last wegen personenbezogener Daten einer Körperschaft des öffentlichen Rechts |
| **Tenancy** | 5–20 Versorgungswerke im ersten Jahr, getrennte Organisationen, strikte Isolation |
| **Datenquellen (Phase 2)** | Mitgliederdaten kommen per API aus bestehenden Legacy-Systemen der Werke — Plattform speichert keine Berechnungen |
| **Identität (Phase 2)** | Federated Auth / bestehende Werk-Identitäten, MFA-fähig |
| **Tech-Stack** | Payload CMS + Puck Editor; Team ist bei beiden Greenfield |
| **Sprache** | Deutsch für Content und CMS-UI; keine i18n-Anforderung (v2) |
| **Administration** | Entwickler sind Admins (keine separate Admin-Rolle) |

---

## 10. Offene Punkte / Annahmen

| # | Offener Punkt | Impact |
|---|---|---|
| 1 | **Feature-Parity-Checkliste existiert noch nicht** — muss aus Scrivito-Dokumentation abgeleitet werden, bevor Anforderungen final sind | Hoch |
| 2 | **Parallelbetrieb + einmaliger Cutover je Site** benötigt explizite Konsistenz-/Rollback-Regeln in den Anforderungen | Mittel |
| 3 | **„Höchster Sicherheitsstandard" ist noch nicht messbar** — konkrete Anforderungen (BSI, Pen-Test, Audit) erst für Portal-Phase definieren | Hoch |
| 4 | **Kostenziel unter Scrivito** — konkreter Betrag TBD | Mittel |
| 5 | **Tenant-Onboarding** — manuell oder produktisiert (Self-Service)? Bei 5–20 Werken vermutlich manuell, aber klären | Mittel |
| 6 | **Anzahl/Stärke der Legacy-APIs** der einzelnen Werke variiert vermutlich — Integrationsfähigkeit je Werk prüfen (Phase 2) | Mittel (Phase 2) |

---

## 11. Nächste Schritte (Doku-Pipeline)

1. ~~Problem Statement schärfen~~ — **erledigt** (Klarifizierung eingearbeitet)
2. **Engineering Intent Document** (`docs/intent.md`): Problem, Users, Goals, Core Capabilities,
   Out of Scope, Constraints, Risks, Success Criteria.
3. **Requirements** (`docs/requirements.md`): funktionale/nicht-funktionale Anforderungen,
   Business Rules, Berechtigungen, Constraints, Acceptance Criteria.
4. **PRD**, Personas/Use Cases, Technical Spec, Architektur, Tests, Implementierung.
