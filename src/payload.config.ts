import 'dotenv/config'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { postgresAdapter } from '@payloadcms/db-postgres'
import { buildConfig } from 'payload'
import { Pages } from './collections/Pages'
import { Tenants } from './collections/Tenants'
import { Users } from './collections/Users'
import { healthEndpoint } from './endpoints/health'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

const serverURL = process.env.NEXT_PUBLIC_SERVER_URL ?? 'http://localhost:3000'
const secret = process.env.PAYLOAD_SECRET

if (!secret) {
  throw new Error(
    'PAYLOAD_SECRET is not set. Copy .env.example to .env and generate a 32-byte secret.',
  )
}

if (!process.env.DATABASE_URI) {
  throw new Error('DATABASE_URI is not set. Copy .env.example to .env.')
}

export default buildConfig({
  secret,
  serverURL,
  cors: [serverURL],
  csrf: [serverURL],
  admin: {
    user: 'users',
    importMap: {
      baseDir: path.resolve(dirname),
    },
    meta: {
      titleSuffix: '— PayloadPuck',
    },
  },
  collections: [Users, Tenants, Pages],
  endpoints: [healthEndpoint],
  db: postgresAdapter({
    pool: {
      connectionString: process.env.DATABASE_URI,
      connectionTimeoutMillis: 5_000,
      max: 10,
    },
    idType: 'uuid',
    // Migrations are the only schema path. No dev auto-push (T-001 DoD).
    push: false,
    migrationDir: path.resolve(dirname, 'migrations'),
  }),
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
    // Fail-closed local API types: `draft` is rejected on collections without
    // drafts, so an accidental draft/publish mix-up fails at compile time
    // (prototype findings B-1/B-2).
    strictDraftTypes: true,
  },
})
