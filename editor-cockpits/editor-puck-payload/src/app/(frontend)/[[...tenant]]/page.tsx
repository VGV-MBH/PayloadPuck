import config from '@payload-config'
import { PageRenderer } from '@delmaredigital/payload-puck/render'
import { getPayload } from 'payload'
import { notFound, redirect } from 'next/navigation'
import { puckConfig, editorialLayouts } from '@/puck/config'
import { collectUnknownComponentTypes } from '@/puck/unknown-guard'

/**
 * ============================================================
 *  MANDANTEN-ROUTE  /<tenant-slug>/<page-slug>
 * ============================================================
 *
 * Beispiel:  /avn/            → Startseite des Werks „avn"
 *            /avn/mitglied-werden
 *            /apotheker-nord/news
 *
 * Der erste Pfadabschnitt wählt den Mandanten, alle weiteren bilden den
 * Seitenpfad (FR-101: mehrere Werke aus einer Instanz).
 *
 * Rendering = Server-Side (FR-402/AC-3). Hier wird bewusst KEIN Puck-Editor
 * eingebunden, nur der `PageRenderer`. Der Editor existiert ausschließlich im
 * Admin unter /admin/puck-editor/… — niemals auf der Public-Seite.
 */
export const dynamic = 'force-dynamic'

type Params = { params: Promise<{ tenant?: string[] }> }

const parseSegments = (segments?: string[]) => {
  const [tenantSlug, ...rest] = segments ?? []
  return {
    tenantSlug: tenantSlug ?? null,
    pagePath: rest.length ? `/${rest.join('/')}` : '/',
  }
}

export default async function TenantPage({ params }: Params) {
  const { tenant } = await params
  const { tenantSlug, pagePath } = parseSegments(tenant)

  // Kein Pfadabschnitt (Aufruf von "/") → auf die Demo-Startseite des ersten
  // Mandanten leiten. In Produktion entscheidet hier die Domain (Tenant.domain).
  if (!tenantSlug) redirect('/avn/')

  const payload = await getPayload({ config })

  // Unbekannter Mandant → 404. Niemals 403 (technical-spec §6): fremde Inhalte
  // dürfen nicht einmal in ihrer Existenz bestätigt werden.
  const tenantResult = await payload.find({
    collection: 'tenants',
    where: { slug: { equals: tenantSlug } },
    limit: 1,
    overrideAccess: true,
  })

  const tenantDoc = tenantResult.docs[0]
  if (!tenantDoc) notFound()

  const pageResult = await payload.find({
    collection: 'pages',
    where: {
      and: [
        { slug: { equals: pagePath } },
        { tenant: { equals: tenantDoc.id } },
        { _status: { equals: 'published' } },
      ],
    },
    limit: 1,
    overrideAccess: true,
  })

  const page = pageResult.docs[0]
  if (!page) notFound()

  const puckData = (page as { puckData?: unknown }).puckData ?? null

  /**
   * UNKNOWN-BLOCK-GUARD — kein stiller Datenverlust.
   *
   * Puck überspringt einen Block, dessen Typ die Config nicht kennt,
   * **ohne Fehler und ohne Warnung**. Der Block bleibt in `puckData` stehen,
   * erscheint aber nie auf der Seite. Für den Redakteur sieht das aus wie
   * ein Fehler im System — und der Inhalt ist faktisch weg.
   *
   * Das ist real passiert: `editorConfig` ist ein `'use client'`-Modul und im
   * Server-Graphen eine leere Client-Referenz. Die Renderer-Config kannte
   * dadurch nur unsere 11 Widgets — der Plugin-`Accordion` verschwand.
   *
   * Deshalb prüfen wir VOR dem Rendern, ob jeder Block-Typ bekannt ist, und
   * melden es laut. Im Dev-Modus als `console.error`, in Produktion zusätzlich
   * im Server-Log — aber die Seite rendert trotzdem, damit ein Redakteur
   * seine Arbeit nicht verliert.
   */
  const unbekannteTypen = collectUnknownComponentTypes(puckData, puckConfig)
  if (unbekannteTypen.length > 0) {
    console.error(
      `[Puck-Render] ⛔ Unbekannte Bausteine in "${pagePath}" (Mandant ${tenantSlug}): ` +
        `${unbekannteTypen.join(', ')}. Diese Blöcke werden NICHT gerendert. ` +
        'Ursache: Editor- und Renderer-Config kennen unterschiedliche Bausteine.',
    )
  }

  /**
   * WICHTIG: `config={puckConfig}` UND `layouts={editorialLayouts}`.
   *
   * `config` — die ausgelieferte Seite muss DIESELBE Komponenten-Konfiguration
   * kennen wie der Editor. Sonst rendert PageRenderer nur den leeren Rahmen: er
   * findet für `HeaderBar`, `HeroSlider` usw. keine Komponente und überspringt
   * sie stillschweigend.
   *
   * `layouts` — OHNE diesen Parameter fällt PageRenderer auf
   * `DEFAULT_LAYOUTS` des Plugins zurück (default 1200px / landing /
   * full-width). Dann gilt im Renderer eine ANDERE Layout-Liste als im
   * Editor-Auswahlfeld. Der Redakteur wählt „Breite Seite", die Daten tragen
   * `full-width`, der Renderer kennt den Wert nicht und bricht die Seite auf
   * die 1200px des `default`-Layouts um.
   *
   * Beides zusammen: Konfiguration, Layouts und Feld-Optionen stammen aus der
   * EINEN Quelle `@/puck/config`. Dann kann nichts divergieren.
   */
  return (
    <PageRenderer
      data={puckData as never}
      config={puckConfig}
      layouts={editorialLayouts}
      className="pw-page"
    />
  )
}
