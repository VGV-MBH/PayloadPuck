import './globals.css'
import type { ReactNode } from 'react'

export const metadata = {
  title: 'Versorgungswerk-Plattform',
  description: 'Puck als visueller Editor · Payload als Multisite-CMS',
}

/**
 * Root-Layout der Public-Seite.
 *
 * WICHTIG für FR-402/AC-3: Dieses Layout fügt der Public-Seite KEIN
 * Client-JavaScript hinzu. Alle Interaktion auf der ausgelieferten Seite läuft
 * über CSS (Hover) und native `<details>`-Elemente.
 */
const Layout = ({ children }: { children: ReactNode }) => (
  <html lang="de">
    <body
      style={{
        margin: 0,
        fontFamily:
          'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
        color: '#1c1f23',
        background: '#fff',
        WebkitFontSmoothing: 'antialiased',
      }}
    >
      {children}
    </body>
  </html>
)

export default Layout
