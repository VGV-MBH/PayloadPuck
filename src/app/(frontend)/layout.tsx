import type { ReactNode } from 'react'

export const metadata = {
  title: 'PayloadPuck',
  description: 'Mandantenfähige Website-Plattform für Versorgungswerke',
}

type Args = {
  children: ReactNode
}

const Layout = ({ children }: Args) => (
  <html lang="de">
    <body
      style={{
        margin: 0,
        fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif',
        background: '#f6f7f9',
        color: '#1c1f23',
      }}
    >
      {children}
    </body>
  </html>
)

export default Layout
