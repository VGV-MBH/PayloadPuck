import { NextResponse } from 'next/server'
import { getPage, listPages, savePageData } from '@/lib/db'

export async function GET(req: Request) {
  const slug = new URL(req.url).searchParams.get('slug')

  if (!slug) {
    return NextResponse.json({ pages: await listPages() })
  }

  const page = await getPage(slug)
  if (!page) {
    return NextResponse.json({ error: 'Seite nicht gefunden.' }, { status: 404 })
  }
  return NextResponse.json({ page })
}

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as
    | { slug?: string; data?: unknown }
    | null

  if (!body?.slug || !body?.data) {
    return NextResponse.json({ error: 'slug und data sind erforderlich.' }, { status: 400 })
  }

  const page = await getPage(body.slug)
  if (!page) {
    return NextResponse.json({ error: 'Seite nicht gefunden.' }, { status: 404 })
  }

  await savePageData(body.slug, body.data)
  return NextResponse.json({ ok: true, slug: body.slug, savedAt: new Date().toISOString() })
}
