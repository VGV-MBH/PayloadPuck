# Annex A — Scrivito Feature-Parity Checklist

**Status:** In Arbeit (Draft) · **Erstellt:** 21.10.2026 · **Owner:** Product Owner (nicht Engineering)
**Referenziert von:** FR-304, AC-2, S3, OQ-TS-2 (`technical-spec.md` §480), T-051 (`task-plan.md` §205)
**Zweck:** Jeder Eintrag muss am Ende **implementiert** oder **formell als out-of-scope akzeptiert** sein
(AC-2: „implemented or formally accepted as out of scope with stakeholder sign-off").

> **Blocker-Wirkung:** Diese Checkliste blockiert den **Widget-Registry-Freeze** (OQ-TS-2).
> `task-plan.md` §315: *„Blocks widget-registry freeze; content task for product owner, not engineering."*
> Bis Annex A vollständig ist, gilt das Widget-Set in T-051 als **vorläufig**.

---

## 0. Abgrenzung — was hier hineingehört und was nicht

| Gehört in Annex A | Gehört **nicht** in Annex A |
|---|---|
| Scrivito-**Editor-Fähigkeiten** (was ein Redakteur tun kann) | Technische Beweise (→ `prototype-report-10-20-2026.md`) |
| Scrivito-**Widget-/Element-Typen** (Tabs, Toggle, Teaser …) | Unsere Anforderungs-IDs (→ `requirements.md`) |
| Scrivito-**Workflow-Fähigkeiten** (Freigabe, Versionierung, Vorschau) | Infrastruktur (→ `technical-spec.md`, `task-plan.md`) |

**Wichtig:** Ein Scrivito-Element ist **nicht** automatisch ein Puck-Widget. Ein Element kann
(a) ein Widget werden, (b) eine Layout-Variante, (c) eine Konfiguration eines bestehenden Widgets,
oder (d) durch unsere Architektur anders gelöst werden. Spalte **„Umsetzung"** hält das fest.

---

## 1. Verifizierte Befunde

### A-01 · Tab-Navigation — **bestätigt (21.10.2026)**

| Feld | Inhalt |
|---|---|
| **Scrivito-Feature** | Tab-Navigation — **`<ul>` mit `<li>`-Kind-Elementen** |
| **Semantik** | **Navigation**, d. h. Klick auf einen Reiter **navigiert zu einer anderen Seite/URL**. *Kein* Inhalt umschaltendes Panel-Widget. |
| **Quelle** | Stakeholder-Aussage, 21.10.2026 (Abgleich mit Scrivito-Doku steht noch aus) |
| **Parität nötig?** | **Ja** — Tab-Navigation ist ein Standard-Website-Bauelement; ohne sie fehlt Redakteuren das Hauptmenü. |
| **Umsetzung** | **Widget `TabNavigation`** (neu, ergänzt T-051-Set). Struktur: `<nav>` → `<ul>` → `<li><a href="…">`. |
| **Architektur-Konflikt?** | **Nein.** Reines Server-Component-Render, kein Client-JS, kein `useState`. Voll kompatibel mit **FR-402** (Single Preview Semantics) und **NFR-401** (LCP ≤ 2.5 s) und **NFR-302** (semantisch, tastaturbedienbar). |
| **Restrisiko** | Gering. Offen ist nur **Link-Ziel-Validierung**: Zielpfad muss im **eigenen Tenant** existieren (§6-Konvention: fremder Tenant → 404, nie 403). |

**Abgrenzung zu den anderen Widgets:** Weil A-01 reine **Navigation** ist, ist es **nicht** das
Inhalt-umschaltende Tab-Widget, das wir im Gespräch als möglichen Architekturkonflikt identifiziert
hatten (Radio+`:checked` / Client-Island / `<details>`). Dieser Konflikt **entsteht durch A-01 nicht**.
Er bleibt offen, falls Scrivito zusätzlich ein **Inhalt umschaltendes** Tab-/Toggle-Element hat — siehe **O-01**.

**Konsequenz für T-051:** Das Widget-Set wächst um ein 9. Widget.
`Heading, Text, Image, TwoColumn, Card, Accordion, LinkList, CTA` **+ `TabNavigation`**
— **O-02 entschieden (21.10.2026): zwei getrennte Widgets** (`TabNavigation` rendert `<nav>`-Landmark,
`LinkList` eine Inhaltsliste; Feld-Schema und Link-Validierung werden geteilt).

---

## 2. Offene Punkte aus A-01

| ID | Offen | Auswirkung | Klärung durch |
|---|---|---|---|
| **O-01** | Hat Scrivito **zusätzlich** ein Inhalt umschaltendes Tab-/Toggle-/Panels-Element? | Falls ja: Architektur-Entscheidung nötig (Radio-CSS vs. Client-Island vs. `<details>`), FR-402/AC-3-Risiko | PO: Scrivito-Doku/Demo sichten |
| **O-02** | Sind `TabNavigation` und `LinkList` **dasselbe** Widget (nur unterschiedlich gestylt) oder zwei? | Bestimmt, ob T-051 8 oder 9 Widgets baut; beeinflusst die Allow-List-Granularität (FR-204) | ✅ **ENTSCHIEDEN 21.10.2026: zwei getrennte Widgets.** Datenform identisch (`{label, href}[]`), aber: (1) `TabNavigation` rendert `<nav>`+`<ul>` als **Landmark** (WCAG-Vertrag, NFR-302) — eine Inhaltslinkliste darf das nicht sein; (2) FR-204-Allow-List muss Hauptnavigation und Inhalts-Querverweise **unabhängig** steuern können; (3) Mobile/Burger-Verhalten (O-03) betrifft nur `TabNavigation`. **Geteilt werden Feld-Schema (`{label, href}`-Repeater) und Link-Validierung gegen den eigenen Tenant (§6-Konvention: fremder Tenant → 404).** |
| **O-03** | Scrivito-Tabs: Anzahl Reiter begrenzt? Verschachtelbar? Responsive-Verhalten (Burger-Menü)? | Bestimmt Feldvalidierung und ob ein Mobile-Fallback nötig ist | PO: Scrivito-Doku |

---

## 3. Checkliste — noch zu erhebende Scrivito-Fähigkeiten

> Diese Abschnitte sind **Platzhalter**. Sie werden gefüllt, sobald die Scrivito-Doku systematisch
> durchgegangen ist. Jede Zeile braucht am Ende eine Entscheidung in der letzten Spalte.

### 3.1 Widgets / Inhaltselemente

| Scrivito-Element | Parität nötig? | Umsetzung | Entscheidung |
|---|---|---|---|
| Tab-Navigation (`ul`/`li`) | Ja | Widget `TabNavigation` | ✅ aufgenommen (A-01) |
| Accordion / aufklappbar | offen | Widget `Accordion` (schon im T-051-Set) | ⏳ |
| Linkliste | Ja | Widget `LinkList` (schon im T-051-Set) — **getrennt** von A-01, O-02 entschieden | ✅ aufgenommen (O-02) |
| CTA / Button (inkl. `tel:`) | offen | Widget `CTA` (schon im T-051-Set) | ⏳ |
| Bild / Teaser | offen | Widget `Image`, ggf. `Card` | ⏳ |
| _weitere?_ | — | — | ⏳ |

### 3.2 Editor-Fähigkeiten

| Fähigkeit | Parität nötig? | Umsetzung | Entscheidung |
|---|---|---|---|
| In-place Text-Edit | Ja | FR-301, T-031 | ✅ bereits abgedeckt |
| In-place Bild-Ersetzen + Alt-Text | Ja | FR-302, T-032 | ✅ bereits abgeordnet |
| Widgets hinzufügen/verschieben/löschen | Ja | FR-203 | ✅ bereits abgedeckt |
| Undo/Redo | Ja (Limit offen) | FR-205 (20 Aktionen) | ⏳ Limit verifizieren |
| _weitere?_ | — | — | ⏳ |

### 3.3 Workflow-Fähigkeiten

| Fähigkeit | Parität nötig? | Umsetzung | Entscheidung |
|---|---|---|---|
| Vorschau | Ja | FR-402 (Single-Preview-Semantik) | ✅ bewusst anders gelöst |
| Freigabe-/Review-Workflow | offen | **Im MVP out of scope** (PRD §8) | ⏳ formell bestätigen |
| Versionierung / Restore | Ja | FR-405 (20 Versionen, Entwickler-Restore) | ✅ bereits abgedeckt |
| _weitere?_ | — | — | ⏳ |

---

## 4. Abschlusskriterien

Annex A gilt als **vollständig**, wenn:

1. Jede Sektion (§3.1–3.3) gefüllt ist — keine „_weitere?_"-Zeile mehr offen.
2. Jede Zeile eine **Entscheidung** trägt: `aufgenommen` (→ T-051/T-030/T-031/T-032) oder `out-of-scope` (mit Begründung).
3. Jeder `out-of-scope`-Eintrag ist vom **Stakeholder signiert** (AC-2 verlangt das explizit).
4. Die Abgrenzung O-02 (`TabNavigation` vs. `LinkList`) entschieden ist. — ✅ **erledigt 21.10.2026: zwei getrennte Widgets.**
5. Der Widget-Registry-Freeze damit möglich ist (OQ-TS-2 geschlossen).

---

## 5. Historie

| Datum | Änderung | Quelle |
|---|---|---|
| 21.10.2026 | Anlage; A-01 (Tab-Navigation als `ul`/`li`) als erster verifizierter Befund aufgenommen; O-01…O-03 abgeleitet | Stakeholder-Aussage |
| 21.10.2026 | **O-02 entschieden:** `TabNavigation` und `LinkList` bleiben **zwei getrennte Widgets** (Semantik/WCAG, FR-204-Allow-List, Mobile-Sonderweg); geteiltes Feld-Schema + Link-Validierung | Engineering (Feldvergleich) |
