import 'dotenv/config'
import { getPayload } from 'payload'
import config from './payload.config'

/**
 * Idempotent development seed.
 * Creates two tenants with one page each plus a platform Entwickler account.
 *
 * Run with: npm run seed
 */
const DEV_EMAIL = 'dev@payloadpuck.local'
const DEV_PASSWORD = 'ChangeMe-Dev-2026!'

const payload = await getPayload({ config })

const tenants = [
  {
    name: 'Versorgungswerk Nord',
    legalEntity: 'Versorgungswerk Nord Körperschaft des öffentlichen Rechts',
    domain: 'nord.example.test',
    path: '/',
    title: 'Startseite Nord',
  },
  {
    name: 'Versorgungswerk Süd',
    legalEntity: 'Versorgungswerk Süd Körperschaft des öffentlichen Rechts',
    domain: 'sued.example.test',
    path: '/',
    title: 'Startseite Süd',
  },
]

for (const seed of tenants) {
  const existingTenant = await payload.find({
    collection: 'tenants',
    where: { domain: { equals: seed.domain } },
    limit: 1,
    overrideAccess: true,
  })

  const tenant =
    existingTenant.docs[0] ??
    (await payload.create({
      collection: 'tenants',
      data: {
        name: seed.name,
        legalEntity: seed.legalEntity,
        domain: seed.domain,
        status: 'active',
        settings: { locale: 'de', mfa_for_editors: false },
      },
      overrideAccess: true,
    }))

  const existingPage = await payload.find({
    collection: 'pages',
    where: {
      and: [
        { tenant: { equals: tenant.id } },
        { path: { equals: seed.path } },
      ],
    },
    limit: 1,
    overrideAccess: true,
  })

  if (existingPage.docs.length === 0) {
    await payload.create({
      collection: 'pages',
      data: {
        tenant: tenant.id,
        title: seed.title,
        path: seed.path,
        status: 'draft_only',
        draft: { root: { props: {} } },
      },
      overrideAccess: true,
    })
  }

  payload.logger.info(`Tenant bereit: ${tenant.name} (${tenant.domain})`)
}

const existingDev = await payload.find({
  collection: 'users',
  where: { email: { equals: DEV_EMAIL } },
  limit: 1,
  overrideAccess: true,
})

if (existingDev.docs.length === 0) {
  await payload.create({
    collection: 'users',
    data: {
      email: DEV_EMAIL,
      password: DEV_PASSWORD,
      role: 'entwickler',
    },
    overrideAccess: true,
  })
  payload.logger.info(`Entwickler angelegt: ${DEV_EMAIL} / ${DEV_PASSWORD}`)
} else {
  payload.logger.info(`Entwickler existiert bereits: ${DEV_EMAIL}`)
}

payload.logger.info('Seed abgeschlossen.')
await payload.destroy()
