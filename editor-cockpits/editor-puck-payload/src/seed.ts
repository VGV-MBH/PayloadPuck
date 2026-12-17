import 'dotenv/config'
import { getPayload } from 'payload'
import config from './payload.config'

/**
 * ============================================================
 *  SEED — zwei Versorgungswerke mit realistischen Inhalten
 * ============================================================
 *
 * Ziel: nach `npm run seed` ist die Plattform sofort vorzeigbar.
 *
 *   Mandant 1  „avn"            /avn/            (nachgebaut nach apvn.de)
 *   Mandant 2  „apotheker-nord" /apotheker-nord/ (Variante, zeigt Isolation)
 *
 * Beide haben Kopfzeile, Hero, Quick-Links, Teaser, Tabs, Accordion,
 * Dropdown, Buttons und Cookie-Banner — d. h. den kompletten Widget-Satz.
 *
 * Login: siehe unten (EDITOR_*).
 */

const ADMIN_EMAIL = 'admin@versorgungswerk.local'
const ADMIN_PASSWORD = 'CockpitTest-2026!'
const EDITOR_EMAIL = 'redakteur@avn.local'
const EDITOR_PASSWORD = 'CockpitTest-2026!'

const payload = await getPayload({ config })

/* ------------------------------------------------------------------ */
/*  Hilfsfunktionen                                                    */
/* ------------------------------------------------------------------ */

const findOne = async (collection: 'tenants' | 'pages' | 'users', where: Record<string, unknown>) => {
  const res = await payload.find({ collection, where: where as never, limit: 1, overrideAccess: true })
  return res.docs[0]
}

/** Kompletter Widget-Satz eines Mandanten — parametrisiert für beide Werke. */
const buildPuckData = (opts: {
  brand: string
  tenantSlug: string
  headline: string
  subline: string
  phone: string
  quickTitle: string
  faqTitle: string
}) => {
  /** Link innerhalb des Mandanten: /<tenant>/<pfad> */
  const p = (path: string) => `/${opts.tenantSlug}${path}`

  return {
  root: {
    props: {
      title: `Startseite ${opts.brand}`,
      slug: '/',
      isHomepage: true,
      /**
       * Muss einem `value` aus `@/puck/layouts` entsprechen — sonst findet
       * `getLayout()` nichts und die Seite bricht still auf `defaultLayout`
       * (max-width: 1200px) um. Genau so entstand die 1200px-Seite.
       */
      pageLayout: 'full-width',
      showHeader: 'no',
      showFooter: 'no',
    },
  },
  content: [
    {
      type: 'HeaderBar',
      props: {
        id: 'header-1',
        logoTypo: opts.brand,
        phone: opts.phone,
        serviceLabel: 'Telefon Service',
        navItems: [
          { label: 'Für unsere Mitglieder', href: `/${opts.tenantSlug}/`, children: [] },
          {
            label: 'Mitglied werden',
            href: `/${opts.tenantSlug}/mitglied-werden`,
            children: [
              { label: 'Beiträge', href: `/${opts.tenantSlug}/beitraege` },
              { label: 'Beitragsfreistellung', href: `/${opts.tenantSlug}/beitragsfreistellung` },
              { label: 'Selbstständigkeit', href: `/${opts.tenantSlug}/selbststaendigkeit` },
              { label: 'Arbeitslosigkeit', href: `/${opts.tenantSlug}/arbeitslosigkeit` },
            ],
          },
          {
            label: 'Leistungen',
            href: `/${opts.tenantSlug}/leistungen`,
            children: [
              { label: 'Reguläre Altersrente', href: `/${opts.tenantSlug}/regulaere-altersrente` },
              { label: 'Berufsunfähigkeitsrente', href: `/${opts.tenantSlug}/berufsunfaehigkeitsrente` },
              { label: 'Rehabilitation', href: `/${opts.tenantSlug}/rehabilitation` },
            ],
          },
          {
            label: 'News & Infos',
            href: `/${opts.tenantSlug}/news`,
            children: [
              { label: 'News', href: `/${opts.tenantSlug}/news` },
              { label: 'Formulare', href: `/${opts.tenantSlug}/formulare` },
              { label: 'Kiosk', href: `/${opts.tenantSlug}/kiosk` },
              { label: 'Kontakt', href: `/${opts.tenantSlug}/kontakt` },
            ],
          },
        ],
      },
    },
    {
      type: 'CookieBanner',
      props: {
        id: 'cookie-1',
        text: 'Diese Website verwendet Cookies, um Ihnen die bestmögliche Nutzung zu ermöglichen.',
        acceptLabel: 'Verstanden',
        linkLabel: 'Datenschutzerklärung',
        linkHref: p('/datenschutz'),
        position: 'top',
      },
    },
    {
      type: 'HeroSlider',
      props: {
        id: 'hero-1',
        height: 440,
        slides: [
          {
            headline: opts.headline,
            subline: opts.subline,
            imageUrl: '',
            ctaLabel: 'Mitglied werden',
            ctaHref: p('/mitglied-werden'),
          },
          {
            headline: '2,0 % Dynamisierung zum 1. Januar',
            subline: 'Tipp: Eigenvorsorge mit freiwilligen Beiträgen stärken.',
            imageUrl: '',
            ctaLabel: 'Zur Meldung',
            ctaHref: p('/news'),
          },
        ],
      },
    },
    {
      type: 'Tabs',
      props: {
        id: 'tabs-1',
        activeIndex: 0,
        tabs: [
          { label: 'Für unsere Mitglieder', href: p('/') },
          { label: 'Mein Versorgungswerk', href: p('/mein-versorgungswerk') },
          { label: 'Mein Portal', href: p('/mein-portal') },
        ],
      },
    },
    {
      type: 'QuickLinks',
      props: {
        id: 'quick-1',
        title: opts.quickTitle,
        columns: 2,
        links: [
          { label: 'Anmeldung/Mitgliedschaft als Berufsanfänger', href: p('/mitglied-werden'), external: 'no' },
          { label: 'bei einem Arbeitgeber- oder Stellenwechsel', href: p('/arbeitgeber-oder-stellenwechsel'), external: 'no' },
          { label: 'bei Arbeitslosigkeit', href: p('/arbeitslosigkeit'), external: 'no' },
          { label: 'bei Krankengeld- bzw. Verletztengeldbezug', href: p('/kranken-und-verletztengeld'), external: 'no' },
          { label: 'bei einem Auslandsaufenthalt', href: p('/auslandsaufenthalt'), external: 'no' },
          { label: 'zu Mutterschutz und Elternzeit', href: p('/mutterschutz-und-elternzeit'), external: 'no' },
          { label: 'zur Beantragung einer Altersrente', href: p('/regulaere-altersrente'), external: 'no' },
          { label: 'zu Rehabilitationsleistungen', href: p('/rehabilitation'), external: 'no' },
        ],
      },
    },
    {
      type: 'TextBlock',
      props: {
        id: 'text-1',
        heading: 'Ihre Versorgung',
        body: `<p>Wir sind Ihr berufsständisches Versorgungswerk. Egal ob es um Ihre Alters-, Berufsunfähigkeits- oder Hinterbliebenenversorgung geht — wir sind der Ansprechpartner für alle Apothekerinnen und Apotheker.</p>`,
      },
    },
    {
      type: 'TeaserGrid',
      props: {
        id: 'teaser-1',
        teasers: [
          { kicker: 'News', title: 'Hier finden Sie aktuelle Infos und Themen', imageUrl: '', href: p('/news') },
          { kicker: 'Formulare', title: 'Hier finden Sie alle Anträge und Merkblätter', imageUrl: '', href: p('/formulare') },
          { kicker: 'Kiosk', title: 'Hier finden Sie Mitgliedermagazine und Flyer', imageUrl: '', href: p('/kiosk') },
        ],
      },
    },
    {
      type: 'ButtonRow',
      props: {
        id: 'btns-1',
        align: 'center',
        buttons: [
          { text: 'persönliche Beratung', href: p('/kontakt'), variant: 'primary' },
          { text: 'online Rentenberechnung', href: p('/mein-portal'), variant: 'secondary' },
        ],
      },
    },
    {
      type: 'AccordionFaq',
      props: {
        id: 'faq-1',
        title: opts.faqTitle,
        items: [
          {
            question: 'Wann kann ich meine Altersrente beantragen?',
            answer: 'Die reguläre Altersrente kann ab Erreichen der Regelaltersgrenze beantragt werden.',
            defaultOpen: true,
          },
          {
            question: 'Wie wirkt sich Arbeitslosigkeit auf meine Beiträge aus?',
            answer: 'Bei Arbeitslosigkeit gelten besondere Regelungen — Details finden Sie unter „Arbeitslosigkeit".',
            defaultOpen: false,
          },
          {
            question: 'Was ist die Beitragsfreistellung?',
            answer: 'Unter bestimmten Voraussetzungen können Sie sich von der Beitragspflicht befreien lassen.',
            defaultOpen: false,
          },
        ],
      },
    },
    {
      type: 'DropdownNav',
      props: {
        id: 'dd-1',
        label: 'Mitglied – Themen',
        items: [
          { label: 'Beiträge', href: p('/beitraege') },
          { label: 'Beitragsfreistellung', href: p('/beitragsfreistellung') },
          { label: 'freiwillige Beitragszahlung', href: p('/freiwillige-beitragszahlung') },
          { label: 'Selbstständigkeit', href: p('/selbststaendigkeit') },
          { label: 'Wechsel des Kammerbereichs', href: p('/wechsel-des-kammerbereichs') },
        ],
      },
    },
  ],
  }
}

/* ------------------------------------------------------------------ */
/*  1. Mandanten anlegen                                              */
/* ------------------------------------------------------------------ */

const upsertTenant = async (name: string, slug: string, domain: string, primaryColor: string) => {
  const existing = await findOne('tenants', { slug: { equals: slug } })
  if (existing) {
    payload.logger.info(`Mandant existiert: ${slug}`)
    return existing as { id: string; slug: string }
  }
  const created = await payload.create({
    collection: 'tenants',
    data: { name, slug, domain, primaryColor },
    overrideAccess: true,
  })
  payload.logger.info(`Mandant angelegt: ${name} (${slug})`)
  return created as { id: string; slug: string }
}

const avn = await upsertTenant('Apothekerversorgung Niedersachsen', 'avn', 'www.apvn.de', '#0b4a8f')
const nord = await upsertTenant('Apothekerversorgung Nord', 'apotheker-nord', 'www.apotheker-nord.de', '#0f6b4f')

/* ------------------------------------------------------------------ */
/*  2. Startseiten anlegen (je Mandant, published)                    */
/* ------------------------------------------------------------------ */

const upsertPage = async (
  tenantId: string,
  title: string,
  slug: string,
  puckData: ReturnType<typeof buildPuckData>,
) => {
  const existing = await payload.find({
    collection: 'pages',
    where: { and: [{ slug: { equals: slug } }, { tenant: { equals: tenantId } }] } as never,
    limit: 1,
    overrideAccess: true,
  })

  /**
   * `pageLayout` MUSS zusätzlich als Collection-Feld geschrieben werden.
   *
   * Es existiert zweimal: einmal als Spalte `pages.page_layout` (das
   * Auswahlfeld im Admin) und einmal in `puckData.root.props.pageLayout`
   * (was der Puck-Editor im Canvas kennt). `PageRenderer` liest die
   * **puckData**. Der Admin und alle Listen lesen die **Spalte**.
   *
   * Schreiben wir nur die puckData, bleibt die Spalte auf `default` — und
   * sobald jemand im Admin speichert, gewinnt `default` und überschreibt die
   * Absicht. Beide Werte müssen identisch gesetzt werden.
   */
  const pageLayout = puckData.root.props.pageLayout

  if (existing.docs[0]) {
    await payload.update({
      collection: 'pages',
      id: existing.docs[0].id,
      data: { title, pageLayout, puckData, _status: 'published' } as never,
      overrideAccess: true,
    })
    payload.logger.info(`Seite aktualisiert: ${slug} (mandant ${tenantId.slice(0, 8)})`)
    return
  }

  await payload.create({
    collection: 'pages',
    data: {
      title,
      slug,
      tenant: tenantId,
      pageLayout,
      _status: 'published',
      editorVersion: 'puck',
      puckData,
    } as never,
    overrideAccess: true,
  })
  payload.logger.info(`Seite angelegt: ${slug} (mandant ${tenantId.slice(0, 8)})`)
}

await upsertPage(
  avn.id,
  'Startseite — Apothekerversorgung Niedersachsen',
  '/',
  buildPuckData({
    brand: 'Versorgungswerk AVN',
    tenantSlug: 'avn',
    headline: 'Mit einem Klick zum Ziel … z. B. zur DRV-Befreiung',
    subline:
      'Wir, die Apothekerversorgung Niedersachsen, sind Ihr berufsständisches Versorgungswerk für Apothekerinnen und Apotheker in Niedersachsen, Hamburg und Sachsen-Anhalt.',
    phone: '030 816002-0',
    quickTitle: 'Mit einem Klick zum Ziel …',
    faqTitle: 'Häufige Fragen zur AVN',
  }),
)

await upsertPage(
  nord.id,
  'Startseite — Apothekerversorgung Nord',
  '/',
  buildPuckData({
    brand: 'Versorgungswerk Nord',
    tenantSlug: 'apotheker-nord',
    headline: 'Ihre berufsständische Versorgung in Norddeutschland',
    subline:
      'Die Apothekerversorgung Nord betreut ihre Mitglieder in Schleswig-Holstein, Hamburg und Bremen — mit persönlicher Beratung und transparenter Kapitalanlage.',
    phone: '040 123456-0',
    quickTitle: 'Schnellzugriff',
    faqTitle: 'Häufige Fragen zum Werk Nord',
  }),
)

/* ------------------------------------------------------------------ */
/*  3. Benutzer                                                       */
/* ------------------------------------------------------------------ */

const upsertUser = async (email: string, password: string, role: string, tenantId?: string) => {
  const existing = await findOne('users', { email: { equals: email } })
  if (existing) {
    payload.logger.info(`Benutzer existiert: ${email}`)
    return existing
  }
  const created = await payload.create({
    collection: 'users',
    data: {
      email,
      password,
      role,
      ...(tenantId ? { tenant: tenantId } : {}),
    } as never,
    overrideAccess: true,
  })
  payload.logger.info(`Benutzer angelegt: ${email} / ${password} (${role})`)
  return created
}

await upsertUser(ADMIN_EMAIL, ADMIN_PASSWORD, 'entwickler')
await upsertUser(EDITOR_EMAIL, EDITOR_PASSWORD, 'redakteur', avn.id)

/* ------------------------------------------------------------------ */

payload.logger.info('──────────────────────────────────────────────')
payload.logger.info('Seed abgeschlossen.')
payload.logger.info(`  Admin:     http://localhost:3203/admin`)
payload.logger.info(`  AVN:       http://localhost:3203/avn/`)
payload.logger.info(`  Nord:      http://localhost:3203/apotheker-nord/`)
payload.logger.info(`  Entwickler: ${ADMIN_EMAIL} / ${ADMIN_PASSWORD}`)
payload.logger.info(`  Redakteur:  ${EDITOR_EMAIL} / ${EDITOR_PASSWORD} (nur AVN)`)
payload.logger.info('──────────────────────────────────────────────')

await payload.destroy()
