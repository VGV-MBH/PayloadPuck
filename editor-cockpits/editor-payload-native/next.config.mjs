import { withPayload } from '@payloadcms/next/withPayload'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.dirname(fileURLToPath(import.meta.url))

// outputFileTracingRoot stops Next from following the parent repo's lockfile;
// WATCHPACK_POLLING (in the dev script) is required on this UNC share.
/** @type {import('next').NextConfig} */
const nextConfig = {
  outputFileTracingRoot: root,
}

export default withPayload(nextConfig)
