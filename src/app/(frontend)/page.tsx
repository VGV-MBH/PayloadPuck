import Link from 'next/link'

const cardStyle = {
  background: '#ffffff',
  border: '1px solid #e3e6ea',
  borderRadius: 12,
  padding: '28px 32px',
  maxWidth: 640,
  boxShadow: '0 1px 2px rgba(16, 24, 40, 0.04)',
}

export default function HomePage() {
  return (
    <main
      style={{
        minHeight: '100vh',
        display: 'grid',
        placeItems: 'center',
        padding: 24,
      }}
    >
      <section style={cardStyle}>
        <p style={{ margin: 0, fontSize: 12, letterSpacing: 1.2, color: '#667085' }}>
          T-001 · PRODUKTIONS-SCAFFOLD
        </p>
        <h1 style={{ margin: '10px 0 12px', fontSize: 28, lineHeight: 1.2 }}>
          PayloadPuck läuft.
        </h1>
        <p style={{ margin: 0, color: '#475467', lineHeight: 1.6 }}>
          Grundgerüst mit Postgres, Migrationen, Tenant-Guard und Health-Endpoint.
          Editor, Publish und Media folgen in den nächsten Tasks.
        </p>
        <ul style={{ margin: '18px 0 0', paddingLeft: 18, lineHeight: 1.9 }}>
          <li>
            <code>/api/health</code> — DB-Readiness
          </li>
          <li>
            <Link href="/admin">/admin</Link> — Payload-Admin (Entwickler)
          </li>
        </ul>
      </section>
    </main>
  )
}
