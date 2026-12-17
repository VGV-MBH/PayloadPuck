import 'dotenv/config'
import { Pool } from 'pg'

/**
 * V1 uses raw Postgres — deliberately. The question this cockpit answers is
 * "is Puck's editor intuitive?", not "how does Payload store data?". A thin
 * pg layer keeps the editor question uncluttered.
 *
 * V3 replaces this with Payload's own storage layer.
 */
export const pool = new Pool({
  connectionString:
    process.env.DATABASE_URI ?? 'postgres://puckv1:puckv1@127.0.0.1:5434/puckv1',
  connectionTimeoutMillis: 5_000,
  max: 10,
})

export type PageRow = {
  id: string
  slug: string
  title: string
  puck_data: unknown
  updated_at: Date
}

export const getPage = async (slug: string): Promise<PageRow | null> => {
  const { rows } = await pool.query<PageRow>(
    'SELECT id, slug, title, puck_data, updated_at FROM pages WHERE slug = $1 LIMIT 1',
    [slug],
  )
  return rows[0] ?? null
}

export const listPages = async (): Promise<Pick<PageRow, 'id' | 'slug' | 'title' | 'updated_at'>[]> => {
  const { rows } = await pool.query(
    'SELECT id, slug, title, updated_at FROM pages ORDER BY slug',
  )
  return rows
}

export const savePageData = async (slug: string, data: unknown): Promise<void> => {
  await pool.query(
    'UPDATE pages SET puck_data = $2::jsonb, updated_at = now() WHERE slug = $1',
    [slug, JSON.stringify(data)],
  )
}
