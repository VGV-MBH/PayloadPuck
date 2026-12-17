import type { ReactNode } from 'react'

export const metadata = {
  title: 'Cockpit V1 — Puck',
  description: 'Puck-Editor allein, ohne Payload',
}

const Layout = ({ children }: { children: ReactNode }) => (
  <html lang="de">
    <body style={{ margin: 0, fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif', background: '#f6f7f9', color: '#1c1f23' }}>
      {children}
    </body>
  </html>
)

export default Layout
