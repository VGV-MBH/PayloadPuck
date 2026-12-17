import config from '@payload-config'
import { getPayload } from 'payload'

type Media = { url?: string | null; alt?: string | null } | string | null
type Block = { blockType: string; id?: string; [key: string]: unknown }

const url = (m: Media): string | null => (!m || typeof m === 'string' ? null : (m.url ?? null))

/**
 * WICHTIG — dieselben 8 Elemente wie in V1, aber HIER, getrennt von der
 * Felddefinition in `src/blocks.ts`. Das ist das Duplikationsproblem:
 * bei Payload-Blocks schreibt man Darstellung und Felder an zwei Orten.
 */
const render = (b: Block) => {
  switch (b.blockType) {
    case 'heading': {
      const Tag = (b.level === 'h3' ? 'h3' : 'h2') as 'h2' | 'h3'
      return <Tag key={b.id}>{String(b.text ?? '')}</Tag>
    }
    case 'text':
      return <p key={b.id} style={{ lineHeight: 1.65, color: '#344054' }}>{String(b.body ?? '')}</p>
    case 'image':
      return (
        <figure key={b.id} style={{ margin: 0 }}>
          {url(b.image as Media) ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={url(b.image as Media) as string} alt={String(b.alt ?? '')} style={{ maxWidth: 320, borderRadius: 8 }} />
          ) : (
            <div style={{ height: 140, maxWidth: 320, background: '#e3e6ea', borderRadius: 8, display: 'grid', placeItems: 'center', color: '#667085' }}>Kein Bild</div>
          )}
          {b.caption ? <figcaption style={{ fontSize: 13, color: '#667085' }}>{String(b.caption)}</figcaption> : null}
        </figure>
      )
    case 'gallery': {
      const items = Array.isArray(b.images) ? (b.images as Block[]) : []
      return (
        <div key={b.id} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px,1fr))', gap: 12 }}>
          {items.map((it, i) => (
            <figure key={i} style={{ margin: 0 }}>
              {url(it.image as Media) ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={url(it.image as Media) as string} alt={String(it.alt ?? '')} style={{ width: '100%', borderRadius: 8 }} />
              ) : (
                <div style={{ height: 100, background: '#e3e6ea', borderRadius: 8 }} />
              )}
            </figure>
          ))}
        </div>
      )
    }
    case 'dropdown': {
      const opts = Array.isArray(b.options) ? (b.options as Block[]) : []
      return (
        <div key={b.id} style={{ background: '#fff', border: '1px solid #e3e6ea', borderRadius: 10, padding: '16px 18px', maxWidth: 420 }}>
          <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>{String(b.label ?? '')}</label>
          <select style={{ width: '100%', padding: '9px 10px', borderRadius: 8, border: '1px solid #cdd3da', fontSize: 15 }}>
            {opts.map((o, i) => (
              <option key={i} value={String(o.value ?? '')}>{String(o.label ?? '')}</option>
            ))}
          </select>
        </div>
      )
    }
    case 'list': {
      const Tag = (b.ordered === 'ordered' ? 'ol' : 'ul') as 'ol' | 'ul'
      const items = Array.isArray(b.items) ? (b.items as Block[]) : []
      return (
        <Tag key={b.id} style={{ paddingLeft: 24, lineHeight: 1.7 }}>
          {items.map((it, i) => <li key={i}>{String(it.text ?? '')}</li>)}
        </Tag>
      )
    }
    case 'tabs': {
      const tabs = Array.isArray(b.tabs) ? (b.tabs as Block[]) : []
      return (
        <nav key={b.id} aria-label="Abschnittsnavigation">
          <ul style={{ display: 'flex', gap: 6, listStyle: 'none', padding: 0, margin: 0, borderBottom: '2px solid #e3e6ea' }}>
            {tabs.map((t, i) => (
              <li key={i}>
                <a href={String(t.href ?? '#')} style={{ display: 'block', padding: '10px 16px', textDecoration: 'none', color: '#1c1f23', fontWeight: 600, borderBottom: i === 0 ? '2px solid #1c1f23' : '2px solid transparent', marginBottom: -2 }}>
                  {String(t.label ?? '')}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      )
    }
    case 'accordion':
      return (
        <details key={b.id} open={b.open === 'open'} style={{ background: '#fff', border: '1px solid #e3e6ea', borderRadius: 10, padding: '16px 18px' }}>
          <summary style={{ fontWeight: 600, cursor: 'pointer' }}>{String(b.title ?? '')}</summary>
          <div style={{ marginTop: 10, color: '#344054', lineHeight: 1.65 }}>{String(b.content ?? '')}</div>
        </details>
      )
    default:
      return <pre key={b.id} style={{ background: '#fff', padding: 12, fontSize: 12 }}>{JSON.stringify(b, null, 2)}</pre>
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
        V2 · PAYLOAD NATIVE · GERENDERTE SEITE
      </p>
      <h1 style={{ margin: '10px 0 4px' }}>{page?.title ?? 'Keine Seite geseedet'}</h1>
      <p style={{ margin: '0 0 24px', color: '#475467', lineHeight: 1.6 }}>
        Dieselben 8 Elemente wie in V1 — aber im Admin erscheinen sie als{' '}
        <a href="/admin/collections/pages">Formularfelder</a>, nicht als Seite. Das ist der Kontrollfall.
      </p>

      {layout.length === 0 ? (
        <p style={{ color: '#b42318' }}>Keine Blöcke. Zuerst <code>npm run seed</code> ausführen.</p>
      ) : (
        <div style={{ display: 'grid', gap: 18 }}>{layout.map(render)}</div>
      )}

      <hr style={{ margin: '32px 0 16px', border: 0, borderTop: '1px solid #e3e6ea' }} />
      <p style={{ fontSize: 13, color: '#667085' }}>
        Blöcke: {layout.length} ({layout.map((b) => b.blockType).join(', ') || '—'})
      </p>
    </main>
  )
}
