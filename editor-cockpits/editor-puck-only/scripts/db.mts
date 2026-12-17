import 'dotenv/config'
import { Pool } from 'pg'

/**
 * Thin pg bootstrap for V1. Args: init | seed | reset
 *
 * The seed data is inlined rather than imported from src/lib/puck-config.tsx —
 * `node --experimental-strip-types` cannot resolve extensionless TS imports on
 * this UNC share (verified: ERR_MODULE_NOT_FOUND). Keeping the seed self-contained
 * avoids depending on a loader behaviour that does not work here.
 */
const pool = new Pool({
  connectionString:
    process.env.DATABASE_URI ?? 'postgres://puckv1:puckv1@127.0.0.1:5434/puckv1',
})

const initialData = {
  root: { props: { title: 'Cockpit V1' } },
  content: [
    { type: 'Heading', props: { id: 'h1', text: 'Willkommen beim Versorgungswerk', level: 'h2' } },
    {
      type: 'Text',
      props: {
        id: 't1',
        body: '<strong>Klicken Sie auf diesen Text</strong> — er wird direkt an Ort und Stelle bearbeitbar. Das ist FR-301.',
      },
    },
    {
      type: 'Tabs',
      props: {
        id: 'tabs1',
        tabs: [
          { label: 'Startseite', href: '/' },
          { label: 'Mitgliedschaft', href: '/mitgliedschaft' },
          { label: 'Beiträge', href: '/beitraege' },
        ],
      },
    },
    { type: 'Image', props: { id: 'img1', src: '', alt: 'Beispielbild', caption: 'Ein Beispielbild' } },
    {
      type: 'Gallery',
      props: {
        id: 'gal1',
        images: [
          { url: '', alt: 'Bild A' },
          { url: '', alt: 'Bild B' },
          { url: '', alt: 'Bild C' },
        ],
      },
    },
    {
      type: 'Dropdown',
      props: {
        id: 'dd1',
        label: 'Ihre Auswahl',
        value: '',
        options: [
          { label: 'Mitgliedschaft', value: 'mitgliedschaft' },
          { label: 'Beiträge', value: 'beitraege' },
        ],
      },
    },
    { type: 'List', props: { id: 'l1', ordered: '', items: [{ text: 'Erster Eintrag' }, { text: 'Zweiter Eintrag' }] } },
    { type: 'Accordion', props: { id: 'a1', title: 'Häufige Frage', content: 'Die Antwort steht hier.', open: 'open' } },
  ],
}

const init = async () => {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS pages (
      id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      slug        text UNIQUE NOT NULL,
      title       text NOT NULL,
      puck_data   jsonb NOT NULL DEFAULT '{}'::jsonb,
      updated_at  timestamptz NOT NULL DEFAULT now()
    );
  `)
  console.log('✔ Schema bereit (Tabelle "pages").')
}

const seed = async () => {
  await pool.query(
    `INSERT INTO pages (slug, title, puck_data)
     VALUES ($1, $2, $3::jsonb)
     ON CONFLICT (slug) DO UPDATE
       SET title = EXCLUDED.title, puck_data = EXCLUDED.puck_data, updated_at = now()`,
    ['startseite', 'Startseite', JSON.stringify(initialData)],
  )
  console.log('✔ Seed fertig: /edit/startseite mit allen 8 Elementen.')
}

const reset = async () => {
  await pool.query('DROP TABLE IF EXISTS pages;')
  console.log('✔ Tabelle "pages" entfernt.')
}

const cmd = process.argv[2]
const run = { init, seed, reset }[cmd ?? '']

if (!run) {
  console.error('Verwendung: node scripts/db.mts <init|seed|reset>')
  process.exit(1)
}

await run()
await pool.end()
