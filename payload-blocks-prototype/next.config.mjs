import { withPayload } from '@payloadcms/next/withPayload'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

// Ensure Next treats THIS directory as the root, not the parent repository.
// Without this, Next follows the parent lockfile and mixes .next state.
const root = path.dirname(fileURLToPath(import.meta.url))

// Same UNC-share workaround as the main scaffold: polling watcher when the
// project directory is a \\server\share\... path. No-op on a local disk.
const onNetworkShare = process.cwd().startsWith('\\\\') || process.env.PAYLOADPUCK_UNC === '1'

/** @type {import('next').NextConfig} */
const nextConfig = {
  outputFileTracingRoot: root,
  ...(onNetworkShare
    ? {
        webpack: (config) => {
          config.watchOptions = {
            poll: 1000,
            aggregateTimeout: 300,
            ignored: ['**/node_modules/**', '**/.next/**'],
          }
          return config
        },
      }
    : {}),
}

export default withPayload(nextConfig)
