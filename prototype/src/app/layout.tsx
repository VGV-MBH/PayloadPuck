import type { ReactNode } from "react";

export const metadata = {
  title: "PayloadPuck Prototyp",
  description: "Risiko-Prototyp: Multi-Tenant CMS mit Puck In-Place-Editing",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="de">
      <body style={{ margin: 0 }}>{children}</body>
    </html>
  );
}
