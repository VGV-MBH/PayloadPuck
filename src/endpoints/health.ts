import { randomUUID } from 'node:crypto'
import type { Endpoint } from 'payload'

/**
 * GET /api/health — liveness + database readiness (T-001 DoD, NFR-502 baseline).
 *
 * Returns 200 only when a real query succeeds. A failing DB returns 503 so the
 * load balancer can drain traffic; the response never leaks connection details.
 */
export const healthEndpoint: Endpoint = {
  path: '/health',
  method: 'get',
  handler: async (req) => {
    const correlationId = req.headers.get('x-correlation-id') ?? randomUUID()
    const startedAt = Date.now()

    try {
      await req.payload.count({ collection: 'tenants', overrideAccess: true })
      return Response.json(
        {
          status: 'ok',
          checks: { database: 'ok' },
          latencyMs: Date.now() - startedAt,
          uptimeSeconds: Math.round(process.uptime()),
          correlationId,
        },
        {
          status: 200,
          headers: {
            'Cache-Control': 'no-store',
            'X-Correlation-Id': correlationId,
          },
        },
      )
    } catch (error) {
      req.payload.logger.error({
        err: error,
        msg: 'Health check failed: database not ready',
        correlationId,
      })
      return Response.json(
        {
          status: 'error',
          checks: { database: 'unavailable' },
          latencyMs: Date.now() - startedAt,
          correlationId,
        },
        {
          status: 503,
          headers: {
            'Cache-Control': 'no-store',
            'X-Correlation-Id': correlationId,
          },
        },
      )
    }
  },
}
