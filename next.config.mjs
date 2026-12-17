import { withPayload } from '@payloadcms/next/withPayload'

// This project may live on a UNC network share (\\server\share\...). On such
// paths the native file watcher fails with "UNKNOWN: unknown error, watch",
// flooding the log and preventing a usable dev server.
//
// IMPORTANT: Next 16 ignores `webpack.watchOptions` for Watchpack — the ONLY
// reliable suppression is the WATCHPACK_POLLING environment variable, which is
// set in the `dev` / `build` scripts (see package.json). It is also set here as
// a belt-and-braces measure for callers that bypass the scripts.
//
// Turbopack additionally cannot create its junction points on a UNC path
// ("failed to create junction point ... Access is denied (os error 5)"), so the
// scripts use webpack (`--webpack`). Both workarounds are no-ops on a local disk.
const onNetworkShare = process.cwd().startsWith('\\\\') || process.env.PAYLOADPUCK_UNC === '1'

if (onNetworkShare && !process.env.WATCHPACK_POLLING) {
  process.env.WATCHPACK_POLLING = 'true'
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  ...(onNetworkShare
    ? {
        // Kept for older Next/webpack combinations; Next 16 relies on the env
        // var above for Watchpack specifically.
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
