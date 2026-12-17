import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.dirname(fileURLToPath(import.meta.url))

// UNC-Share workaround: Next 16 needs WATCHPACK_POLLING (set in the dev script).
// outputFileTracingRoot stops Next from following the parent repo's lockfile.
/** @type {import('next').NextConfig} */
const nextConfig = {
  outputFileTracingRoot: root,
}

export default nextConfig
