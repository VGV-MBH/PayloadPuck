import { notFound } from 'next/navigation'
import { getPage } from '@/lib/db'
import { PuckEditor } from './PuckEditor'

export const dynamic = 'force-dynamic'

export default async function EditPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const page = await getPage(slug)
  if (!page) notFound()

  return <PuckEditor slug={slug} data={page.puck_data} />
}
