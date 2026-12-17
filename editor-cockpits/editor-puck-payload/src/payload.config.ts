import 'dotenv/config'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { postgresAdapter } from '@payloadcms/db-postgres'
import { createPuckPlugin } from '@delmaredigital/payload-puck/plugin'
import { buildConfig } from 'payload'
import { Media } from './collections/Media'
import { Pages } from './collections/Pages'
import { Tenants } from './collections/Tenants'
import { Users } from './collections/Users'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

const serverURL = process.env.NEXT_PUBLIC_SERVER_URL ?? 'http://localhost:3203'
const secret = process.env.PAYLOAD_SECRET

if (!secret) throw new Error('PAYLOAD_SECRET is not set.')
if (!process.env.DATABASE_URI) throw new Error('DATABASE_URI is not set.')

/**
 * ============================================================
 *  V3 — PUCK ALS VISUELLER EDITOR + PAYLOAD ALS MULTISITE-CMS
 * ============================================================
 *
 * `createPuckPlugin` erledigt drei Dinge automatisch:
 *   1. legt die `pages`-Collection mit Puck-Feldern an (puckData, editorVersion,
 *      SEO, Drafts, Homepage-Flag, Conversion-Tracking …)
 *   2. registriert API-Endpunkte unter `/api/puck/:collection/:id`
 *   3. registriert die Editor-Ansicht `/admin/puck-editor/pages/:id`
 *
 * Wir erweitern das um MULTISITE:
 *   - `additionalFields` hängt das Pflichtfeld `tenant` an jede Seite
 *   - Access-Control beschränkt Redakteure auf ihr eigenes Werk
 *   - `collectionOverrides` beschriftet die Admin-Spalten sinnvoll
 */
export default buildConfig({
  secret,
  serverURL,
  cors: [serverURL],
  csrf: [serverURL],
  admin: {
    user: 'users',
    importMap: { baseDir: path.resolve(dirname) },
    meta: { titleSuffix: '— Versorgungswerk-Plattform (Puck + Payload)' },
    components: {
      /**
       * Der PuckConfigProvider muss ÜBER der Admin-Oberfläche liegen, damit die
       * Puck-Editor-Ansicht ihre Komponenten findet. Das ist die einzige
       * Stelle, an der der Editor Konfiguration vom Client erhält.
       */
      providers: ['@/components/admin/PuckProvider'],
    },
  },
  collections: [Users, Tenants, Media, Pages],
  plugins: [
    createPuckPlugin({
      pagesCollection: 'pages',

      /**
       * autoGenerateCollection: false — WIR definieren die Pages-Collection
       * selbst (src/collections/Pages.ts). Grund: das automatisch erzeugte
       * `slug`-Feld wäre GLOBAL eindeutig. Für Multisite muss der Pfad nur
       * INNERHALB eines Werks eindeutig sein — sonst könnte nur ein einziges
       * Versorgungswerk eine Startseite unter `/` besitzen.
       *
       * Wir behalten alle Puck-Felder über `getPuckFields()`; die eigene
       * Collection ergänzt `tenant` und den Index (tenant, slug).
       */
      autoGenerateCollection: false,

      /**
       * Isolation nach FR-102/FR-103: Lesen offen (die öffentliche Website
       * rendert serverseitig), Schreiben nur mit Anmeldung. Die mandanten-
       * scharfe Grenze steht in src/collections/Pages.ts `access`.
       */
      access: {
        read: () => true,
        create: ({ req }) => Boolean(req.user),
        update: ({ req }) => Boolean(req.user),
        delete: ({ req }) => Boolean(req.user),
      },

      admin: {
        buttonLabel: 'Visual Editor öffnen',
        buttonPosition: 'main',
      },

      /**
       * Das Puck-Vorschau-iframe lädt diese Stylesheets. Ohne sie sieht der
       * Redakteur im Editor eine ungestylte Seite — der häufigste Grund für
       * „der Editor zeigt nicht, was ich bekomme".
       *
       * Der Tailwind-Build erzeugt `public/puck-editor-styles.css`
       * (siehe package.json → `build:puck-css`).
       */
      editorStylesheets: ['/puck-editor-styles.css'],
    }),
  ],
  db: postgresAdapter({
    pool: {
      connectionString: process.env.DATABASE_URI,
      connectionTimeoutMillis: 5_000,
      max: 10,
    },
    idType: 'uuid',
    push: false,
    migrationDir: path.resolve(dirname, 'migrations'),
  }),
  typescript: { outputFile: path.resolve(dirname, 'payload-types.ts') },
})
