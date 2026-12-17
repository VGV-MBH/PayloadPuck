import type { ComponentConfig } from '@puckeditor/core'
import {
  AccordionFaqConfig,
  ButtonRowConfig,
  CookieBannerConfig,
  DropdownNavConfig,
  HeaderBarConfig,
  HeroSliderConfig,
  ImageBlockConfig,
  QuickLinksConfig,
  TabsConfig,
  TeaserGridConfig,
  TextBlockConfig,
} from './widgets'

/**
 * ============================================================
 *  DIE GEMEINSAME DEFINITION
 * ============================================================
 *
 * Editor- und Renderer-Config entstehen aus **dieser** Datei. Sie unterscheiden
 * sich nur in ihrer `base`:
 *
 *   Editor   → `editorConfig`  (Client-Varianten, mit `fields`)
 *   Renderer → `baseConfig`    (server-sichere Varianten, nur `render`)
 *
 * So können die beiden nicht mehr auseinanderlaufen. Genau das war der Fehler:
 * vorher hatte nur der Editor die Plugin-Komponenten, der Renderer nicht.
 */

/**
 * Unsere apvn.de-Domänen-Widgets — die 11 Bausteine, die ein
 * Versorgungswerk-Redakteur tatsächlich braucht.
 */
export const VERSORGUNGSWERK_WIDGETS: Record<string, ComponentConfig<never>> = {
  HeaderBar: HeaderBarConfig as ComponentConfig<never>,
  HeroSlider: HeroSliderConfig as ComponentConfig<never>,
  QuickLinks: QuickLinksConfig as ComponentConfig<never>,
  TeaserGrid: TeaserGridConfig as ComponentConfig<never>,
  Tabs: TabsConfig as ComponentConfig<never>,
  AccordionFaq: AccordionFaqConfig as ComponentConfig<never>,
  DropdownNav: DropdownNavConfig as ComponentConfig<never>,
  ButtonRow: ButtonRowConfig as ComponentConfig<never>,
  ImageBlock: ImageBlockConfig as ComponentConfig<never>,
  TextBlock: TextBlockConfig as ComponentConfig<never>,
  CookieBanner: CookieBannerConfig as ComponentConfig<never>,
}

/**
 * ── `exclude`: was der Redakteur NICHT sehen soll ──
 *
 * WICHTIG: Diese Liste MUSS in Editor- UND Renderer-Config identisch sein.
 * Sonst zeigt der Editor etwas an, das der Renderer nicht kennt — Puck
 * überspringt solche Blöcke **stillschweigend**, ohne Fehler und ohne Warnung.
 * Genau das war der „im Editor sichtbar, auf der Seite nicht"-Fehler.
 *
 * ENTFERNT (echte Plugin-Interna, für eine Redaktion nutzlos):
 *   Template   → Seiten-Template-Mechanik des Plugins, wir haben eigene Widgets
 *   Spacer     → reiner Abstandshelfer, `Section`-Abstände genügen
 *   RichText   → Volltext-Editor nur für den Editor-Pfad; die öffentliche
 *                Seite bleibt serverseitig (FR-402/AC-3)
 *
 * BEHALTEN — und zwar bewusst:
 *   Accordion  → der Redakteur benutzt ihn aktiv (Befund aus der Praxis!)
 *   Button, Card, Divider, Heading, Text, Image, Flex,
 *   Container, Section, Columns, Grid
 *
 * Zu `Accordion` eine ausdrückliche Entscheidung: Es war das Element, das
 * „im Editor sichtbar, auf der Seite nicht" reproduziert hat. Die korrekte
 * Reaktion ist NICHT, es zu verstecken — das würde das Symptom kaschieren und
 * dem Redakteur ein Werkzeug nehmen, das er benutzt. Der Fehler lag in der
 * Config-Divergenz, und der ist behoben (siehe `editor-config.ts`).
 *
 * Zu `Accordion` vs. `AccordionFaq`: Beide existieren. `Accordion` ist die
 * Plugin-Variante (Tailwind-Klassen, `AccordionClient` mit `useState`).
 * `AccordionFaq` ist unser apvn.de-Widget (rein `<details>`, kein Client-JS —
 * FR-402/AC-3). Beide rendern jetzt, beide sind benutzbar.
 */
export const EXCLUDED_COMPONENTS = ['Template', 'Spacer', 'RichText']

/**
 * Unsere eigenen Kategorien. Sie erscheinen zusätzlich zu den verbleibenden
 * Plugin-Kategorien (`layout` — nach `exclude` bleiben dort Container,
 * Section, Columns, Grid).
 */
export const VERSORGUNGSWERK_KATEGORIEN = {
  kopf: {
    title: 'Kopf & Navigation',
    components: ['HeaderBar', 'Tabs', 'DropdownNav'],
    defaultExpanded: true,
  },
  inhalte: {
    title: 'Inhalts-Bausteine',
    components: ['HeroSlider', 'QuickLinks', 'TeaserGrid', 'TextBlock', 'ImageBlock', 'ButtonRow'],
    defaultExpanded: true,
  },
  dynamisch: {
    title: 'Dynamische Elemente',
    components: ['AccordionFaq', 'CookieBanner'],
  },
}
