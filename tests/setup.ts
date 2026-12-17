import 'dotenv/config'

// Fail fast in tests instead of importing a config that throws.
process.env.PAYLOAD_SECRET ??= 'test-only-secret-not-for-production-0123456789abcdef'
process.env.NEXT_PUBLIC_SERVER_URL ??= 'http://localhost:3000'
