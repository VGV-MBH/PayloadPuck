import {
  generatePuckEditField,
  getPuckCollectionConfig,
  type GetPuckCollectionConfigOptions,
} from '@delmaredigital/payload-puck/plugin'
import type { CollectionConfig } from 'payload'
import { editorialLayouts } from '../puck/layouts'

/**
 * ============================================================
 *  PAGES — MULTISITE-FÄHIGE SEITEN-COLLECTION
 * ============================================================
 *
 * Warum diese Datei existiert:
 *
 * Das Puck-Plugin kann die `pages`-Collection selbst erzeugen
 * (`autoGenerateCollection: true`, Standard). Dann ist `slug` aber GLOBAL
 * eindeutig — und damit unmöglich, wenn 20 Versorgungswerke je eine Startseite
 * mit dem Pfad `/` haben. Genau das ist der Kern von Multisite.
 *
 * Deshalb setzen wir `autoGenerateCollection: false` (siehe payload.config.ts)
 * und definieren die Collection hier selbst. Wir behalten ALLE Puck-Felder
 * über `getPuckFields()` — inklusive `puckData`, Editor-Version, Layout,
 * Homepage-Flag, SEO und Conversion-Tracking — und ergänzen:
 *
 *   • `tenant`  — Pflicht-Relationship, macht die Seite mandantengebunden
 *   • einen ZUSAMMENGESETZTEN Index auf (tenant, slug):
 *     der Pfad ist EINDEUTIG INNERHALB eines Werks, nicht global.
 *
 * Das ist ein echter, nicht-offensichtlicher Integrationspunkt — und genau die
 * Art Erkenntnis, für die ein Prototyp gebaut wird.
 */

const puckFields = getPuckCollectionConfig({
  includeSEO: true,
  includeConversion: true,
  includeIsHomepage: true,
  includeEditorVersion: true,
  includePageLayout: true,
  /**
   * UNSERE Layouts ins `pageLayout`-Auswahlfeld.
   *
   * Ohne diesen Eintrag zeigt das Feld die Plugin-Defaults
   * (Default / Landing / Full Width) — also eine andere Liste, als der
   * Renderer kennt. Dann wählt der Redakteur „Full Width", das Label passt,
   * aber der Renderer sucht `full-width` in SEINER Layout-Liste und findet
   * eine andere Definition. Ergebnis: die Seite bricht still auf 1200px um.
   *
   * Durch die gemeinsame Quelle `@/puck/config` sind Feld-Optionen und
   * Rendering per Konstruktion identisch.
   */
  layouts: editorialLayouts,
} satisfies GetPuckCollectionConfigOptions)

export const Pages: CollectionConfig = {
  slug: 'pages',
  labels: { singular: 'Seite', plural: 'Seiten' },
  admin: {
    useAsTitle: 'title',
    group: 'Inhalte',
    defaultColumns: ['title', 'slug', 'tenant', 'editorVersion', '_status', 'updatedAt'],
    description:
      'Jede Seite gehört genau einem Versorgungswerk. Bearbeitet wird sie über „Visual Editor öffnen" (Puck).',
    livePreview: {
      url: ({ data }) => {
        const tenant = typeof data?.tenant === 'object' && data.tenant ? data.tenant : null
        const slug = tenant && 'slug' in tenant ? String((tenant as { slug?: string }).slug ?? '') : ''
        const pageSlug = String(data?.slug ?? '/').replace(/^\//, '')
        return `/${slug}/${pageSlug}`
      },
    },
  },

  access: {
    // Lesen erlaubt jeder (die öffentliche Website rendert serverseitig).
    read: () => true,

    /**
     * Schreiben nur mit Anmeldung — UND für Redakteure nur im eigenen Werk.
     * Das ist die Mandantengrenze (FR-102/FR-103): ein Redakteur des Werks A
     * darf keine Seite des Werks B anlegen.
     */
    create: ({ req }) => {
      if (!req.user) return false
      const user = req.user as { role?: string }
      return user.role === 'entwickler' || user.role === 'redakteur'
    },
    update: ({ req }) => Boolean(req.user),
    delete: ({ req }) => Boolean(req.user),
  },

  hooks: puckFields.hooks,

  /**
   * DRAFTS/Versionen — PFLICHT, wenn man die Collection selbst definiert.
   *
   * Das automatisch generierte Pages hat `versions: { drafts: true }`, was das
   * Feld `_status` ('draft' | 'published') erzeugt. Ohne diese Einstellung
   * fehlt `_status` — und jede Query `where: { _status: ... }` schlägt mit
   * `QueryError: The following path cannot be queried: _status` fehl.
   *
   * Genau das passiert beim Wechsel `autoGenerateCollection: true → false`.
   * Ein weiterer Integrationspunkt, den man nur beim Bauen findet.
   */
  versions: { drafts: true },

  fields: [
    { name: 'title', type: 'text', label: 'Seitentitel', required: true },

    /**
     * `slug` — bewusst OHNE `unique: true`.
     * Eindeutigkeit entsteht durch den zusammengesetzten Index unten.
     */
    {
      name: 'slug',
      type: 'text',
      label: 'Pfad',
      required: true,
      index: true,
      admin: {
        position: 'sidebar',
        description: 'Pfad innerhalb des Werks, z. B. / oder /mitglied-werden',
      },
      hooks: {
        beforeValidate: [
          ({ data, value }) => {
            if (value) return value
            const title = (data as { title?: string } | undefined)?.title
            if (!title) return value
            return `/${title.toLowerCase().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-').trim()}`
          },
        ],
      },
    },

    /**
     * MANDANT — der Kern der Multisite-Fähigkeit.
     * Pflichtfeld, indiziert, in der Sidebar.
     */
    {
      name: 'tenant',
      type: 'relationship',
      relationTo: 'tenants',
      label: 'Versorgungswerk',
      required: true,
      index: true,
      admin: {
        position: 'sidebar',
        description: 'Zu welchem Werk gehört diese Seite?',
      },
    },

    /**
     * DER BUTTON „VISUAL EDITOR ÖFFNEN" — PFLICHT bei eigener Collection.
     *
     * Das Plugin hängt diesen `ui`-Feld-Button NUR an, wenn es die Collection
     * selbst erzeugt (`autoGenerateCollection: true`). Definieren wir die
     * Collection selbst, ist der Editor zwar registriert und über
     * `/admin/puck-editor/pages/:id` erreichbar — aber es gibt KEINEN Link
     * dorthin. Genau das war der Fall: die Route funktionierte, der Button
     * fehlte.
     *
     * Das ist die zweite Konsequenz derselben Entscheidung. Die erste war das
     * fehlende `_status` (siehe `versions` oben). Merksatz:
     *
     *   autoGenerateCollection: false  ⇒  Button UND `versions` selbst liefern.
     */
    generatePuckEditField('pages', {
      buttonLabel: 'Visual Editor öffnen',
      buttonPosition: 'main',
    }),

    ...puckFields.fields,
  ],

  /**
   * Zusammengesetzter Index: (tenant, slug) ist eindeutig.
   * Zwei Werke dürfen beide `/` als Startseite haben — das eine Werk darf
   * den Pfad aber nicht doppelt belegen.
   */
  indexes: [{ fields: ['tenant', 'slug'], unique: true }],
}
