import { defineConfig, globalIgnores } from 'eslint/config'
import nextVitals from 'eslint-config-next/core-web-vitals'

export default defineConfig([
  ...nextVitals,
  globalIgnores([
    '.next/**',
    'node_modules/**',
    'prototype/**',
    // Throwaway comparisons — each is its own project with its own ESLint setup
    // and its own .next build output. The root config must not lint them:
    // linting other projects' generated chunks produces false failures.
    'payload-blocks-prototype/**',
    'editor-cockpits/**',
    'src/migrations/**',
    'src/payload-types.ts',
    'next-env.d.ts',
  ]),
])
