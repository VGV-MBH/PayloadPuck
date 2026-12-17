import { getPayload } from 'payload'
import config from '@payload-config'

type Media = { url?: string | null; alt?: string | null } | string | null

const mediaUrl = (m: Media): string | null => {
  if (!m || typeof m === 'string') return null
  return m.url ?? null
}

const mediaAlt = (m: Media): string => {
  if (!m || typeof m === 'string') return ''
  return m.alt ?? ''
}

type Block = {
  blockType: string
  id?: string
  [key: string]: unknown
}

const Hero = ({ block }: { block: Block }) => (
  <section style={{ background: '#eef2ff', borderRadius: 12, padding: '32px 28px', marginBottom: 24 }}>
    <h2 style={{ margin: '0 0 8px' }}>{String(block.headline ?? '')}</h2>
    {block.subline ? <p style={{ margin: '0 0 16px', color: '#475467' }}>{String(block.subline)}</p> : null}
    {block.image && mediaUrl(block.image as Media) ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={mediaUrl(block.image as Media) as string}
        alt={mediaAlt(block.image as Media)}
        style={{ maxWidth: 320, borderRadius: 8, marginBottom: 16 }}
      />
    ) : null}
    {block.buttonHref ? (
      <a
        href={String(block.buttonHref)}
        style={{
          display: 'inline-block',
          background: '#1c1f23',
          color: '#fff',
          padding: '10px 18px',
          borderRadius: 8,
          textDecoration: 'none',
        }}
      >
        {String(block.buttonLabel ?? 'Weiter')}
      </a>
    ) : null}
  </section>
)

const Cta = ({ block }: { block: Block }) => (
  <section style={{ background: '#fff', border: '1px solid #e3e6ea', borderRadius: 12, padding: '24px 28px', marginBottom: 24 }}>
    <p style={{ margin: '0 0 12px' }}>{String(block.text ?? '')}</p>
    {block.phone ? (
      // tel: opens the phone app on mobile — plain HTML, no JavaScript.
      <a
        href={`tel:${String(block.phone).replace(/[^\d+]/g, '')}`}
        style={{
          display: 'inline-block',
          background: '#047857',
          color: '#fff',
          padding: '10px 18px',
          borderRadius: 8,
          textDecoration: 'none',
          marginRight: 10,
        }}
      >
        {String(block.buttonLabel ?? 'Anrufen')}
      </a>
    ) : null}
    {block.email ? <a href={`mailto:${String(block.email)}`}>{String(block.email)}</a> : null}
  </section>
)

const Gallery = ({ block }: { block: Block }) => {
  const items = Array.isArray(block.items) ? (block.items as Block[]) : []
  return (
    <section style={{ marginBottom: 24 }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 16 }}>
        {items.map((item, i) => {
          const url = mediaUrl(item.image as Media)
          return (
            <figure key={String(item.id ?? i)} style={{ margin: 0 }}>
              {url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={url} alt={String(item.alt ?? '')} style={{ width: '100%', borderRadius: 8 }} />
              ) : (
                <div style={{ height: 120, background: '#e3e6ea', borderRadius: 8 }} />
              )}
              {item.caption ? (
                <figcaption style={{ fontSize: 13, color: '#667085', marginTop: 6 }}>
                  {String(item.caption)}
                </figcaption>
              ) : null}
            </figure>
          )
        })}
      </div>
    </section>
  )
}

const renderBlock = (block: Block) => {
  switch (block.blockType) {
    case 'hero':
      return <Hero key={block.id} block={block} />
    case 'cta':
      return <Cta key={block.id} block={block} />
    case 'gallery':
      return <Gallery key={block.id} block={block} />
    default:
      return (
        <pre key={block.id} style={{ background: '#fff', padding: 12, fontSize: 12 }}>
          {JSON.stringify(block, null, 2)}
        </pre>
      )
  }
}

export default async function HomePage() {
  const payload = await getPayload({ config })
  const result = await payload.find({
    collection: 'pages',
    where: { slug: { equals: '/startseite' } },
    limit: 1,
  })
  const page = result.docs[0]
  const layout = (page?.layout ?? []) as Block[]

  return (
    <main style={{ maxWidth: 780, margin: '0 auto', padding: '40px 24px' }}>
      <p style={{ margin: 0, fontSize: 12, letterSpacing: 1.2, color: '#667085' }}>
        P1 · PAYLOAD BLOCKS · GERENDERTE SEITE
      </p>
      <h1 style={{ margin: '10px 0 4px' }}>{page?.title ?? 'Keine Seite geseedet'}</h1>
      <p style={{ margin: '0 0 24px', color: '#475467', lineHeight: 1.6 }}>
        Das hier ist die <strong>gerenderte</strong> Ausgabe der Blöcke. Im Admin unter{' '}
        <a href="/admin/collections/pages">/admin/collections/pages</a> siehst du dieselben Blöcke als{' '}
        <strong>Formularfelder</strong> — das ist der Unterschied zwischen „CMS-Backend&quot; und
        „visuellem Editor&quot;.
      </p>

      {layout.length === 0 ? (
        <p style={{ color: '#b42318' }}>
          Keine Blöcke gefunden. Zuerst <code>npm run seed</code> ausführen.
        </p>
      ) : (
        layout.map(renderBlock)
      )}

      <hr style={{ margin: '32px 0 16px', border: 0, borderTop: '1px solid #e3e6ea' }} />
      <p style={{ fontSize: 13, color: '#667085' }}>
        Blöcke im Datenmodell: {layout.length} (
        {layout.map((b) => b.blockType).join(', ') || '—'}) · <code>type: &apos;blocks&apos;</code> ist eine
        flache, sortierbare Liste.
      </p>
    </main>
  )
}
