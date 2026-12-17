import 'dotenv/config'
import fs from 'node:fs'
import path from 'node:path'
import { getPayload } from 'payload'
import config from './payload.config'

/**
 * V2 seed: one admin user, three demo images, and one page carrying all 8 block
 * types — the same element set as V1, so the comparison is fair.
 */
const EDITOR_EMAIL = 'redakteur@cockpit.local'
const EDITOR_PASSWORD = 'CockpitTest-2026!'

const payload = await getPayload({ config })

/** Tiny valid PNG so upload fields have a real row. Colour is cosmetic. */
const png = () =>
  Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==',
    'base64',
  )

const mediaDir = path.resolve(process.cwd(), 'media')
fs.mkdirSync(mediaDir, { recursive: true })

const upsertMedia = async (filename: string, alt: string) => {
  const existing = await payload.find({
    collection: 'media',
    where: { filename: { equals: filename } },
    limit: 1,
    overrideAccess: true,
  })
  if (existing.docs[0]) return existing.docs[0] as { id: string }

  const filePath = path.join(mediaDir, filename)
  if (!fs.existsSync(filePath)) fs.writeFileSync(filePath, png())

  return (await payload.create({
    collection: 'media',
    data: { alt },
    filePath,
    overrideAccess: true,
  })) as { id: string }
}

const hero = await upsertMedia('v2-hero.png', 'Beispielbild')
const a = await upsertMedia('v2-a.png', 'Bild A')
const b = await upsertMedia('v2-b.png', 'Bild B')
void hero

const existingPage = await payload.find({
  collection: 'pages',
  where: { slug: { equals: '/startseite' } },
  limit: 1,
  overrideAccess: true,
})

if (existingPage.docs.length === 0) {
  await payload.create({
    collection: 'pages',
    data: {
      title: 'Startseite',
      slug: '/startseite',
      layout: [
        { blockType: 'heading', text: 'Willkommen beim Versorgungswerk', level: 'h2' },
        {
          blockType: 'text',
          body: 'Im Admin erscheint dieser Text als Textfeld — nicht als anklickbarer Absatz. Das ist der Unterschied zu V1.',
        },
        {
          blockType: 'tabs',
          tabs: [
            { label: 'Startseite', href: '/' },
            { label: 'Mitgliedschaft', href: '/mitgliedschaft' },
            { label: 'Beiträge', href: '/beitraege' },
          ],
        },
        { blockType: 'image', image: a.id, alt: 'Beispielbild', caption: 'Ein Beispielbild' },
        {
          blockType: 'gallery',
          images: [
            { image: a.id, alt: 'Bild A' },
            { image: b.id, alt: 'Bild B' },
          ],
        },
        {
          blockType: 'dropdown',
          label: 'Ihre Auswahl',
          options: [
            { label: 'Mitgliedschaft', value: 'mitgliedschaft' },
            { label: 'Beiträge', value: 'beitraege' },
          ],
        },
        {
          blockType: 'list',
          ordered: 'unordered',
          items: [{ text: 'Erster Eintrag' }, { text: 'Zweiter Eintrag' }],
        },
        { blockType: 'accordion', title: 'Häufige Frage', content: 'Die Antwort steht hier.', open: 'open' },
      ],
    },
    overrideAccess: true,
  })
  payload.logger.info('Seite „Startseite" mit 8 Blöcken angelegt.')
} else {
  payload.logger.info('Seite existiert bereits — übersprungen.')
}

const existingUser = await payload.find({
  collection: 'users',
  where: { email: { equals: EDITOR_EMAIL } },
  limit: 1,
  overrideAccess: true,
})

if (existingUser.docs.length === 0) {
  await payload.create({
    collection: 'users',
    data: { email: EDITOR_EMAIL, password: EDITOR_PASSWORD },
    overrideAccess: true,
  })
  payload.logger.info(`Redakteur angelegt: ${EDITOR_EMAIL} / ${EDITOR_PASSWORD}`)
} else {
  payload.logger.info(`Redakteur existiert bereits: ${EDITOR_EMAIL}`)
}

payload.logger.info('Seed abgeschlossen. Admin: http://localhost:3202/admin')
await payload.destroy()
