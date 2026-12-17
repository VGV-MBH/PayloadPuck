import 'dotenv/config'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { postgresAdapter } from '@payloadcms/db-postgres'
import { buildConfig } from 'payload'
import { Media } from './collections/Media'
import { Pages } from './collections/Pages'
import { Users } from './collections/Users'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

const serverURL = process.env.NEXT_PUBLIC_SERVER_URL ?? 'http://localhost:3100'
const secret = process.env.PAYLOAD_SECRET

if (!secret) {
  throw new Error('PAYLOAD_SECRET is not set. Copy .env.example to .env.')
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
      titleSuffix: '— Payload Blocks P1',
    },
  },
  collections: [Users, Media, Pages],
  db: postgresAdapter({
    pool: {
      connectionString: process.env.DATABASE_URI,
      connectionTimeoutMillis: 5_000,
      max: 10,
    },
    idType: 'uuid',
    // Migrations are the only schema path (same convention as the scaffold).
    push: false,
    migrationDir: path.resolve(dirname, 'migrations'),
  }),
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
})
