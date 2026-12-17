import 'dotenv/config'
import fs from 'node:fs'
import path from 'node:path'
import { getPayload } from 'payload'
import config from './payload.config'

/**
 * Idempotent P1 seed: one admin user, three demo media assets, and one page
 * carrying all three block types. Run with `npm run seed`.
 */
const EDITOR_EMAIL = 'redakteur@blocks.local'
const EDITOR_PASSWORD = 'BlocksTest-2026!'

const payload = await getPayload({ config })

/** Tiny 1x1 PNGs served under distinct colours so the gallery shows something. */
const PNG = (hex: string) => {
  const buf = Buffer.from(
    `iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==`,
    'base64',
  )
  // Colour is cosmetic; the point is a valid image row for the upload field.
  void hex
  return buf
}

const mediaDir = path.resolve(process.cwd(), 'media')
fs.mkdirSync(mediaDir, { recursive: true })

type CreatedMedia = { id: string; url?: string | null }

const upsertMedia = async (filename: string, alt: string): Promise<CreatedMedia> => {
  const existing = await payload.find({
    collection: 'media',
    where: { filename: { equals: filename } },
    limit: 1,
    overrideAccess: true,
  })
  if (existing.docs[0]) return existing.docs[0] as unknown as CreatedMedia

  const filePath = path.join(mediaDir, filename)
  if (!fs.existsSync(filePath)) fs.writeFileSync(filePath, PNG('#94a3b8'))

  return (await payload.create({
    collection: 'media',
    data: { alt },
    filePath,
    overrideAccess: true,
  })) as unknown as CreatedMedia
}

const heroImage = await upsertMedia('p1-hero.png', 'Beispielbild Hero')
const galleryA = await upsertMedia('p1-gallery-a.png', 'Beispielbild Galerie A')
const galleryB = await upsertMedia('p1-gallery-b.png', 'Beispielbild Galerie B')

payload.logger.info(`Medien bereit: ${heroImage.id}, ${galleryA.id}, ${galleryB.id}`)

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
        {
          blockType: 'hero',
          headline: 'Willkommen beim Versorgungswerk',
          subline:
            'Dieser Block wird im Admin als Formular angezeigt — nicht als gerenderte Hero-Komponente.',
          buttonLabel: 'Mehr erfahren',
          buttonHref: '/mitgliedschaft',
          image: heroImage.id,
        },
        {
          blockType: 'cta',
          text: 'Fragen zu Ihrer Mitgliedschaft? Rufen Sie uns an.',
          phone: '+49 30 1234567',
          email: 'kontakt@blocks.local',
          buttonLabel: 'Jetzt anrufen',
        },
        {
          blockType: 'gallery',
          items: [
            { image: galleryA.id, alt: 'Beispielbild A', caption: 'Bild A' },
            { image: galleryB.id, alt: 'Beispielbild B', caption: 'Bild B' },
          ],
        },
      ],
    },
    overrideAccess: true,
  })
  payload.logger.info('Seite „Startseite" mit 3 Blöcken angelegt.')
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

payload.logger.info('Seed abgeschlossen. Admin: http://localhost:3100/admin')
await payload.destroy()
