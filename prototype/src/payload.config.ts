import path from "path";
import { buildConfig } from "payload";
import { sqliteAdapter } from "@payloadcms/db-sqlite";
import { Pages, PublishEvents, Tenants, Users } from "./collections";

/**
 * Prototype config — T-001/T-003 slice.
 * DB: local SQLite file (no cloud dependency for the risk prototype; prod = Aurora Postgres, T-002).
 * All tenant-owned tables carry `tenant` relationship = the data-access scoping key (FR-103/P-1).
 */
export default buildConfig({
  secret: process.env.PAYLOAD_SECRET || "prototype-only-secret-change-me",
  typescript: { outputFile: path.resolve("src/payload-types.ts") },
  db: sqliteAdapter({
    client: {
      url: process.env.DATABASE_URL || "file:prototype.db",
    },
    // CRITICAL: without transactionOptions the sqlite adapter swaps beginTransaction()
    // for a stub that resolves null => publish would NOT be atomic (T-022/FR-403).
    // "immediate" locks the DB at BEGIN, avoiding SQLITE_BUSY upgrade deadlocks on writes.
    transactionOptions: { behavior: "immediate" },
    // WAL: readers never block the publish-writer (and vice versa) — required for a
    // single-file DB serving the editor + public site concurrently.
    wal: true,
    // Wait up to 5 s instead of failing instantly on transient locks (default is 0!).
    busyTimeout: 5000,
  }),
  collections: [Users, Tenants, Pages, PublishEvents],
  graphQL: { disable: true },
  telemetry: false,
  cors: [],
  upload: {},
});
