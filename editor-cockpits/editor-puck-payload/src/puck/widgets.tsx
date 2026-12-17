import type { ComponentConfig } from '@puckeditor/core'
import type { ReactNode } from 'react'

/**
 * ============================================================
 *  APVN-WIDGETS — eigener Baustein-Satz für das Versorgungswerk
 * ============================================================
 *
 * Diese Komponenten bilden die Struktur von https://www.apvn.de/ nach:
 *
 *   HeaderBar        — Telefonzeile + Logo + Hauptnavigation (apvn.de: oben)
 *   HeroSlider       — großes Key-Visual mit Bild + Text (apvn.de: Startseite)
 *   QuickLinks       — "Mit einem Klick zum Ziel" (apvn.de: Linkliste)
 *   TeaserGrid       — News / Formulare / Kiosk (apvn.de: drei Kacheln)
 *   Tabs             — Reiterleiste (A-01-Fall: Navigation)
 *   AccordionFaq     — aufklappbare Fragen (<details>, kein Client-JS)
 *   DropdownNav      — Aufklappmenü einer Hauptnavigation
 *   ButtonRow        — Button-Gruppe (apvn.de: "persönliche Beratung")
 *   ImageBlock       — Einzelbild mit Bildunterschrift
 *   TextBlock        — Fließtext
 *   CookieBanner     — Einwilligungsleiste (dynamisch, CSS-only dismissbar)
 *
 * Warum eigene Komponenten? Die Plugin-Eingebauten (Heading, Text, Image,
 * Accordion …) sind generisch. Ein Versorgungswerk braucht Domänenbausteine —
 * und genau dafür ist Puck da: man schreibt `render` + `fields` in EINER Datei.
 *
 * FR-402/NFR-401: Interaktion ausschließlich per CSS/<details>. Kein eigenes
 * Client-JavaScript in der Public-Ansicht — das bleibt dem Editor vorbehalten.
 */

/* ------------------------------------------------------------------ */
/*  Gemeinsame Typen                                                   */
/* ------------------------------------------------------------------ */

type NavItem = { label: string; href: string; children?: NavChild[] }
type NavChild = { label: string; href: string }

/* ------------------------------------------------------------------ */
/*  Design-Tokens — bewusst als Konstanten, damit die Widgets          */
/*  ohne Tailwind-Klassen auskommen (der Editor-iframe lädt die        */
/*  Frontend-CSS über editorStylesheets).                              */
/* ------------------------------------------------------------------ */

const BRAND = '#0b4a8f'
const BRAND_DARK = '#083a70'
const INK = '#1c1f23'
const MUTED = '#5b6472'
const LINE = '#dfe3e8'
const BG_SOFT = '#f2f5f9'

/* ================================================================== */
/*  1. HEADER BAR — apvn.de-Kopfzeile                                  */
/* ================================================================== */

type HeaderBarProps = {
  logoTypo: string
  phone: string
  serviceLabel: string
  navItems: NavItem[]
}

const HeaderBar = ({ logoTypo, phone, serviceLabel, navItems }: HeaderBarProps) => (
  <header style={{ background: '#fff', borderBottom: `1px solid ${LINE}` }}>
    {/* Service-Zeile */}
    <div
      style={{
        background: BRAND,
        color: '#fff',
        display: 'flex',
        alignItems: 'center',
        gap: 18,
        padding: '7px 24px',
        fontSize: 13,
      }}
    >
      <span style={{ opacity: 0.85 }}>Servicezeiten Mo–Do 8–17 Uhr</span>
      {phone ? (
        <a href={`tel:${phone.replace(/\s/g, '')}`} style={{ marginLeft: 'auto', color: '#fff', textDecoration: 'none', fontWeight: 600 }}>
          ☎ {phone}
        </a>
      ) : null}
      {serviceLabel ? <a href="/kontakt" style={{ color: '#fff', textDecoration: 'underline', opacity: 0.9 }}>{serviceLabel}</a> : null}
    </div>

    {/* Logo + Hauptnavigation */}
    <div style={{ display: 'flex', alignItems: 'center', gap: 28, padding: '14px 24px' }}>
      <a href="/" style={{ fontSize: 21, fontWeight: 800, color: BRAND, textDecoration: 'none', letterSpacing: -0.4 }}>
        {logoTypo}
      </a>

      <nav aria-label="Hauptnavigation" style={{ marginLeft: 'auto' }}>
        <ul style={{ display: 'flex', gap: 22, listStyle: 'none', margin: 0, padding: 0, fontSize: 14.5 }}>
          {(navItems ?? []).map((item, i) => (
            <li key={i} style={{ position: 'relative' }}>
              <a href={item.href} style={{ color: INK, textDecoration: 'none', fontWeight: 600 }}>
                {item.label}
              </a>
              {(item.children ?? []).length > 0 ? (
                /* Dropdown erscheint bei :hover / :focus-within — kein JS. */
                <ul
                  className="pp-nav-dropdown"
                  style={{
                    display: 'none',
                    position: 'absolute',
                    top: '100%',
                    left: 0,
                    minWidth: 230,
                    background: '#fff',
                    border: `1px solid ${LINE}`,
                    borderRadius: 8,
                    padding: '8px 0',
                    listStyle: 'none',
                    margin: '6px 0 0',
                    boxShadow: '0 10px 24px rgba(16,24,40,0.12)',
                    zIndex: 40,
                  }}
                >
                  {(item.children ?? []).map((child, j) => (
                    <li key={j}>
                      <a
                        href={child.href}
                        style={{ display: 'block', padding: '8px 16px', color: INK, textDecoration: 'none', fontSize: 14 }}
                      >
                        {child.label}
                      </a>
                    </li>
                  ))}
                </ul>
              ) : null}
            </li>
          ))}
        </ul>
      </nav>
    </div>

    {/* :hover-Regel als eigenes style-Tag — <details> wäre hier falsch, weil
        die Navigation eine Leiste ist, kein Panel (finding A-01). */}
    <style>{`.pp-nav-dropdown-parent:hover .pp-nav-dropdown, li:focus-within > .pp-nav-dropdown { display: block !important; }`}</style>
  </header>
)

export const HeaderBarConfig: ComponentConfig<HeaderBarProps> = {
  label: 'Header (Kopfzeile)',
  fields: {
    logoTypo: { type: 'text', label: 'Logo-Schriftzug' },
    phone: { type: 'text', label: 'Telefonnummer' },
    serviceLabel: { type: 'text', label: 'Service-Link (Text)' },
    navItems: {
      type: 'array',
      label: 'Hauptnavigation',
      arrayFields: {
        label: { type: 'text', label: 'Menüpunkt' },
        href: { type: 'text', label: 'Link' },
        children: {
          type: 'array',
          label: 'Untermenü',
          arrayFields: {
            label: { type: 'text', label: 'Unterpunkt' },
            href: { type: 'text', label: 'Link' },
          },
          defaultItemProps: { label: 'Unterpunkt', href: '/' },
          getItemSummary: (item: NavChild, i) => item?.label || `Unterpunkt ${(i ?? 0) + 1}`,
        },
      },
      defaultItemProps: { label: 'Neuer Menüpunkt', href: '/', children: [] },
      getItemSummary: (item: NavItem, i) => item?.label || `Menüpunkt ${(i ?? 0) + 1}`,
    },
  },
  defaultProps: {
    logoTypo: 'Versorgungswerk',
    phone: '030 816002-0',
    serviceLabel: 'Telefon Service',
    navItems: [
      { label: 'Für unsere Mitglieder', href: '/', children: [] },
      {
        label: 'Mitglied werden',
        href: '/mitglied-werden',
        children: [
          { label: 'Beiträge', href: '/beitraege' },
          { label: 'Beitragsfreistellung', href: '/beitragsfreistellung' },
          { label: 'Selbstständigkeit', href: '/selbststaendigkeit' },
        ],
      },
      {
        label: 'Leistungen',
        href: '/leistungen',
        children: [
          { label: 'Reguläre Altersrente', href: '/regulaere-altersrente' },
          { label: 'Berufsunfähigkeitsrente', href: '/berufsunfaehigkeitsrente' },
        ],
      },
      { label: 'News & Infos', href: '/news', children: [] },
    ],
  },
  render: HeaderBar,
}

/* ================================================================== */
/*  2. HERO SLIDER — großes Key-Visual                                 */
/* ================================================================== */

type Slide = { headline: string; subline: string; imageUrl: string; ctaLabel: string; ctaHref: string }
type HeroSliderProps = { slides: Slide[]; height: number }

const HeroSlider = ({ slides, height }: HeroSliderProps) => {
  const list = slides ?? []
  return (
    <section style={{ position: 'relative', background: BRAND_DARK, color: '#fff', overflow: 'hidden', minHeight: height }}>
      {list.map((s, i) => (
        <article
          key={i}
          className="pp-slide"
          style={{
            position: i === 0 ? 'relative' : 'absolute',
            inset: 0,
            display: i === 0 ? 'grid' : 'none',
            gridTemplateColumns: '1.1fr 1fr',
            alignItems: 'center',
            gap: 24,
            padding: '48px 24px',
            maxWidth: 1160,
            margin: '0 auto',
          }}
        >
          <div>
            <h1 style={{ fontSize: 40, lineHeight: 1.12, margin: '0 0 14px', letterSpacing: -0.6 }}>{s.headline}</h1>
            <p style={{ fontSize: 17, lineHeight: 1.6, margin: '0 0 22px', opacity: 0.92 }}>{s.subline}</p>
            {s.ctaLabel ? (
              <a
                href={s.ctaHref}
                style={{ display: 'inline-block', background: '#fff', color: BRAND, padding: '12px 22px', borderRadius: 8, fontWeight: 700, textDecoration: 'none' }}
              >
                {s.ctaLabel}
              </a>
            ) : null}
          </div>
          <div style={{ minHeight: 260 }}>
            {s.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={s.imageUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 12 }} />
            ) : (
              <div style={{ height: 260, background: 'rgba(255,255,255,0.14)', borderRadius: 12, display: 'grid', placeItems: 'center', fontSize: 13 }}>
                Bild einfügen (URL im Feld rechts)
              </div>
            )}
          </div>
        </article>
      ))}

      {list.length > 1 ? (
        <div style={{ position: 'absolute', bottom: 16, left: 0, right: 0, display: 'flex', gap: 8, justifyContent: 'center' }}>
          {list.map((_, i) => (
            <span key={i} style={{ width: 9, height: 9, borderRadius: '50%', background: i === 0 ? '#fff' : 'rgba(255,255,255,0.45)' }} />
          ))}
        </div>
      ) : null}
    </section>
  )
}

export const HeroSliderConfig: ComponentConfig<HeroSliderProps> = {
  label: 'Hero (Key-Visual)',
  fields: {
    height: { type: 'number', label: 'Mindesthöhe (px)', min: 220, max: 640 },
    slides: {
      type: 'array',
      label: 'Bilder/Textkombinationen',
      arrayFields: {
        headline: { type: 'text', label: 'Überschrift' },
        subline: { type: 'textarea', label: 'Untertitel' },
        imageUrl: { type: 'text', label: 'Bild-URL' },
        ctaLabel: { type: 'text', label: 'Button-Text' },
        ctaHref: { type: 'text', label: 'Button-Link' },
      },
      defaultItemProps: { headline: 'Neue Überschrift', subline: '', imageUrl: '', ctaLabel: 'Mehr erfahren', ctaHref: '/' },
      getItemSummary: (item: Slide, i) => item?.headline || `Slide ${(i ?? 0) + 1}`,
    },
  },
  defaultProps: {
    height: 420,
    slides: [
      {
        headline: 'Ihre Versorgung in guten Händen',
        subline:
          'Wir sind Ihr berufsständisches Versorgungswerk — Ansprechpartner für Alters-, Berufsunfähigkeits- und Hinterbliebenenversorgung.',
        imageUrl: '',
        ctaLabel: 'Mitglied werden',
        ctaHref: '/mitglied-werden',
      },
      {
        headline: '2,0 % Dynamisierung zum 1. Januar',
        subline: 'Tipp: Eigenvorsorge mit freiwilligen Beiträgen stärken.',
        imageUrl: '',
        ctaLabel: 'Zur Meldung',
        ctaHref: '/news',
      },
    ],
  },
  render: HeroSlider,
}

/* ================================================================== */
/*  3. QUICK LINKS — "Mit einem Klick zum Ziel"                        */
/* ================================================================== */

type QuickLink = { label: string; href: string; external?: string }
type QuickLinksProps = { title: string; links: QuickLink[]; columns: number }

const QuickLinks = ({ title, links, columns }: QuickLinksProps) => (
  <section style={{ maxWidth: 1160, margin: '0 auto', padding: '40px 24px' }}>
    {title ? <h2 style={{ fontSize: 26, margin: '0 0 18px', color: INK }}>{title}</h2> : null}
    <div style={{ columns: columns || 2, columnGap: 32 }}>
      {(links ?? []).map((l, i) => (
        <p key={i} style={{ margin: '0 0 10px', breakInside: 'avoid' }}>
          <a
            href={l.href}
            target={l.external === 'yes' ? '_blank' : undefined}
            rel={l.external === 'yes' ? 'noreferrer' : undefined}
            style={{ color: BRAND, textDecoration: 'none', fontSize: 15, fontWeight: 500 }}
          >
            → {l.label}
          </a>
        </p>
      ))}
    </div>
  </section>
)

export const QuickLinksConfig: ComponentConfig<QuickLinksProps> = {
  label: 'Quick-Links (Linkliste)',
  fields: {
    title: { type: 'text', label: 'Überschrift' },
    columns: { type: 'number', label: 'Spalten', min: 1, max: 4 },
    links: {
      type: 'array',
      label: 'Links',
      arrayFields: {
        label: { type: 'text', label: 'Linktext' },
        href: { type: 'text', label: 'Ziel' },
        external: {
          type: 'radio',
          label: 'Externer Link?',
          options: [
            { label: 'nein', value: 'no' },
            { label: 'ja (neuer Tab)', value: 'yes' },
          ],
        },
      },
      defaultItemProps: { label: 'Neuer Link', href: '/', external: 'no' },
      getItemSummary: (item: QuickLink, i) => item?.label || `Link ${(i ?? 0) + 1}`,
    },
  },
  defaultProps: {
    title: 'Mit einem Klick zum Ziel …',
    columns: 2,
    links: [
      { label: 'Anmeldung/Mitgliedschaft', href: '/mitglied-werden', external: 'no' },
      { label: 'Arbeitgeber- oder Stellenwechsel', href: '/arbeitgeber-oder-stellenwechsel', external: 'no' },
      { label: 'bei Arbeitslosigkeit', href: '/arbeitslosigkeit', external: 'no' },
      { label: 'bei Auslandsaufenthalt', href: '/auslandsaufenthalt', external: 'no' },
    ],
  },
  render: QuickLinks,
}

/* ================================================================== */
/*  4. TEASER GRID — News / Formulare / Kiosk                          */
/* ================================================================== */

type Teaser = { kicker: string; title: string; imageUrl: string; href: string }
type TeaserGridProps = { teasers: Teaser[] }

const TeaserGrid = ({ teasers }: TeaserGridProps) => (
  <section style={{ background: BG_SOFT, padding: '44px 24px' }}>
    <div style={{ maxWidth: 1160, margin: '0 auto', display: 'grid', gap: 24, gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))' }}>
      {(teasers ?? []).map((t, i) => (
        <a
          key={i}
          href={t.href}
          style={{ background: '#fff', borderRadius: 12, overflow: 'hidden', textDecoration: 'none', color: INK, border: `1px solid ${LINE}`, display: 'block' }}
        >
          <div style={{ height: 160, background: BG_SOFT, display: 'grid', placeItems: 'center' }}>
            {t.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={t.imageUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            ) : (
              <span style={{ color: MUTED, fontSize: 12 }}>Teaser-Bild</span>
            )}
          </div>
          <div style={{ padding: '18px 20px 22px' }}>
            {t.kicker ? <p style={{ margin: '0 0 4px', fontSize: 12, letterSpacing: 1, color: MUTED, textTransform: 'uppercase' }}>{t.kicker}</p> : null}
            <h3 style={{ margin: 0, fontSize: 20, lineHeight: 1.3 }}>{t.title}</h3>
          </div>
        </a>
      ))}
    </div>
  </section>
)

export const TeaserGridConfig: ComponentConfig<TeaserGridProps> = {
  label: 'Teaser-Kacheln (Grid)',
  fields: {
    teasers: {
      type: 'array',
      label: 'Kacheln',
      arrayFields: {
        kicker: { type: 'text', label: 'Rubrik (klein)' },
        title: { type: 'textarea', label: 'Titel' },
        imageUrl: { type: 'text', label: 'Bild-URL' },
        href: { type: 'text', label: 'Link' },
      },
      defaultItemProps: { kicker: 'Rubrik', title: 'Kachel-Titel', imageUrl: '', href: '/' },
      getItemSummary: (item: Teaser, i) => item?.title || `Kachel ${(i ?? 0) + 1}`,
    },
  },
  defaultProps: {
    teasers: [
      { kicker: 'News', title: 'Aktuelle Infos und Themen', imageUrl: '', href: '/news' },
      { kicker: 'Formulare', title: 'Alle Anträge und Merkblätter', imageUrl: '', href: '/formulare' },
      { kicker: 'Kiosk', title: 'Mitgliedermagazine und Flyer', imageUrl: '', href: '/kiosk' },
    ],
  },
  render: TeaserGrid,
}

/* ================================================================== */
/*  5. TABS — Reiterleiste (Navigations-Tabs, A-01)                    */
/* ================================================================== */

type TabItem = { label: string; href: string }
type TabsProps = { tabs: TabItem[]; activeIndex: number }

const Tabs = ({ tabs, activeIndex }: TabsProps) => (
  <nav aria-label="Abschnittsnavigation" style={{ maxWidth: 1160, margin: '0 auto', padding: '8px 24px 0' }}>
    <ul style={{ display: 'flex', gap: 4, listStyle: 'none', padding: 0, margin: 0, borderBottom: `2px solid ${LINE}`, flexWrap: 'wrap' }}>
      {(tabs ?? []).map((t, i) => (
        <li key={i}>
          <a
            href={t.href}
            style={{
              display: 'block',
              padding: '11px 18px',
              textDecoration: 'none',
              color: i === (activeIndex || 0) ? BRAND : INK,
              fontWeight: 600,
              fontSize: 14.5,
              borderBottom: i === (activeIndex || 0) ? `2px solid ${BRAND}` : '2px solid transparent',
              marginBottom: -2,
            }}
          >
            {t.label}
          </a>
        </li>
      ))}
    </ul>
  </nav>
)

export const TabsConfig: ComponentConfig<TabsProps> = {
  label: 'Tabs (Reiterleiste)',
  fields: {
    activeIndex: { type: 'number', label: 'Aktiver Reiter (0 = erster)', min: 0, max: 20 },
    tabs: {
      type: 'array',
      label: 'Reiter',
      arrayFields: {
        label: { type: 'text', label: 'Beschriftung' },
        href: { type: 'text', label: 'Ziel-Link' },
      },
      defaultItemProps: { label: 'Neuer Reiter', href: '/' },
      getItemSummary: (item: TabItem, i) => item?.label || `Reiter ${(i ?? 0) + 1}`,
    },
  },
  defaultProps: {
    activeIndex: 0,
    tabs: [
      { label: 'Für unsere Mitglieder', href: '/' },
      { label: 'Mein Versorgungswerk', href: '/mein-versorgungswerk' },
      { label: 'Mein Portal', href: '/mein-portal' },
    ],
  },
  render: Tabs,
}

/* ================================================================== */
/*  6. ACCORDION FAQ — <details>, kein Client-JS                       */
/* ================================================================== */

type FaqItem = { question: string; answer: string; defaultOpen: boolean }
type AccordionFaqProps = { title: string; items: FaqItem[] }

const AccordionFaq = ({ title, items }: AccordionFaqProps) => (
  <section style={{ maxWidth: 880, margin: '0 auto', padding: '40px 24px' }}>
    {title ? <h2 style={{ fontSize: 26, margin: '0 0 18px', color: INK }}>{title}</h2> : null}
    {(items ?? []).map((it, i) => (
      <details
        key={i}
        open={it.defaultOpen === true}
        style={{ background: '#fff', border: `1px solid ${LINE}`, borderRadius: 10, padding: '14px 18px', marginBottom: 10 }}
      >
        <summary style={{ fontWeight: 700, cursor: 'pointer', fontSize: 16 }}>{it.question}</summary>
        <p style={{ margin: '10px 0 0', color: MUTED, lineHeight: 1.65 }}>{it.answer}</p>
      </details>
    ))}
  </section>
)

export const AccordionFaqConfig: ComponentConfig<AccordionFaqProps> = {
  label: 'Accordion (FAQ)',
  fields: {
    title: { type: 'text', label: 'Überschrift' },
    items: {
      type: 'array',
      label: 'Fragen',
      arrayFields: {
        question: { type: 'text', label: 'Frage' },
        answer: { type: 'textarea', label: 'Antwort' },
        defaultOpen: {
          type: 'radio',
          label: 'Standardmäßig offen?',
          options: [
            { label: 'nein', value: false },
            { label: 'ja', value: true },
          ],
        },
      },
      defaultItemProps: { question: 'Neue Frage', answer: 'Antwort hier.', defaultOpen: false },
      getItemSummary: (item: FaqItem, i) => item?.question || `Frage ${(i ?? 0) + 1}`,
    },
  },
  defaultProps: {
    title: 'Häufige Fragen',
    items: [
      { question: 'Wann kann ich meine Altersrente beantragen?', answer: 'Die reguläre Altersrente kann ab Erreichen der Regelaltersgrenze beantragt werden.', defaultOpen: true },
      { question: 'Wie wirkt sich Arbeitslosigkeit auf meine Beiträge aus?', answer: 'Bei Arbeitslosigkeit gelten besondere Regelungen — Details finden Sie unter „Arbeitslosigkeit“.', defaultOpen: false },
    ],
  },
  render: AccordionFaq,
}

/* ================================================================== */
/*  7. DROPDOWN NAV — Aufklappmenü                                     */
/* ================================================================== */

type DropdownNavProps = { label: string; items: NavChild[] }

const DropdownNav = ({ label, items }: DropdownNavProps) => (
  <details
    style={{
      background: '#fff',
      border: `1px solid ${LINE}`,
      borderRadius: 10,
      padding: '14px 18px',
      maxWidth: 420,
    }}
  >
    <summary style={{ fontWeight: 700, cursor: 'pointer', color: BRAND }}>{label}</summary>
    <ul style={{ margin: '12px 0 0', paddingLeft: 18, lineHeight: 1.9 }}>
      {(items ?? []).map((it, i) => (
        <li key={i}>
          <a href={it.href} style={{ color: INK, textDecoration: 'none' }}>
            {it.label}
          </a>
        </li>
      ))}
    </ul>
  </details>
)

export const DropdownNavConfig: ComponentConfig<DropdownNavProps> = {
  label: 'Dropdown-Liste',
  fields: {
    label: { type: 'text', label: 'Beschriftung' },
    items: {
      type: 'array',
      label: 'Einträge',
      arrayFields: {
        label: { type: 'text', label: 'Text' },
        href: { type: 'text', label: 'Link' },
      },
      defaultItemProps: { label: 'Neuer Eintrag', href: '/' },
      getItemSummary: (item: NavChild, i) => item?.label || `Eintrag ${(i ?? 0) + 1}`,
    },
  },
  defaultProps: {
    label: 'Mitglied – Themen',
    items: [
      { label: 'Beiträge', href: '/beitraege' },
      { label: 'Beitragsfreistellung', href: '/beitragsfreistellung' },
      { label: 'Selbstständigkeit', href: '/selbststaendigkeit' },
      { label: 'Arbeitslosigkeit', href: '/arbeitslosigkeit' },
    ],
  },
  render: DropdownNav,
}

/* ================================================================== */
/*  8. BUTTON ROW                                                      */
/* ================================================================== */

type ButtonItem = { text: string; href: string; variant: string }
type ButtonRowProps = { buttons: ButtonItem[]; align: string }

const ButtonRow = ({ buttons, align }: ButtonRowProps) => (
  <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: align || 'flex-start', padding: '20px 24px', maxWidth: 1160, margin: '0 auto' }}>
    {(buttons ?? []).map((b, i) => (
      <a
        key={i}
        href={b.href}
        style={{
          display: 'inline-block',
          padding: '12px 22px',
          borderRadius: 8,
          fontWeight: 700,
          textDecoration: 'none',
          fontSize: 15,
          background: b.variant === 'secondary' ? '#fff' : BRAND,
          color: b.variant === 'secondary' ? BRAND : '#fff',
          border: b.variant === 'secondary' ? `1.5px solid ${BRAND}` : '1.5px solid transparent',
        }}
      >
        {b.text}
      </a>
    ))}
  </div>
)

export const ButtonRowConfig: ComponentConfig<ButtonRowProps> = {
  label: 'Button-Gruppe',
  fields: {
    align: {
      type: 'radio',
      label: 'Ausrichtung',
      options: [
        { label: 'links', value: 'flex-start' },
        { label: 'zentriert', value: 'center' },
        { label: 'rechts', value: 'flex-end' },
      ],
    },
    buttons: {
      type: 'array',
      label: 'Buttons',
      arrayFields: {
        text: { type: 'text', label: 'Beschriftung' },
        href: { type: 'text', label: 'Link' },
        variant: {
          type: 'radio',
          label: 'Stil',
          options: [
            { label: 'primär', value: 'primary' },
            { label: 'sekundär', value: 'secondary' },
          ],
        },
      },
      defaultItemProps: { text: 'Neuer Button', href: '/', variant: 'primary' },
      getItemSummary: (item: ButtonItem, i) => item?.text || `Button ${(i ?? 0) + 1}`,
    },
  },
  defaultProps: {
    align: 'flex-start',
    buttons: [
      { text: 'persönliche Beratung', href: '/kontakt', variant: 'primary' },
      { text: 'online Rentenberechnung', href: '/mein-portal', variant: 'secondary' },
    ],
  },
  render: ButtonRow,
}

/* ================================================================== */
/*  9. IMAGE BLOCK                                                     */
/* ================================================================== */

type ImageBlockProps = { imageUrl: string; alt: string; caption: string; width: number }

const ImageBlock = ({ imageUrl, alt, caption, width }: ImageBlockProps) => (
  <figure style={{ margin: '0 auto', padding: '20px 24px', maxWidth: width || 720, textAlign: 'center' }}>
    {imageUrl ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={imageUrl} alt={alt ?? ''} style={{ width: '100%', borderRadius: 12 }} />
    ) : (
      <div style={{ height: 200, background: BG_SOFT, borderRadius: 12, display: 'grid', placeItems: 'center', color: MUTED, fontSize: 13 }}>
        Kein Bild gewählt
      </div>
    )}
    {caption ? <figcaption style={{ marginTop: 8, fontSize: 13, color: MUTED }}>{caption}</figcaption> : null}
  </figure>
)

export const ImageBlockConfig: ComponentConfig<ImageBlockProps> = {
  label: 'Bild',
  fields: {
    imageUrl: { type: 'text', label: 'Bild-URL' },
    alt: { type: 'text', label: 'Alternativtext (WCAG-Pflicht)' },
    caption: { type: 'text', label: 'Bildunterschrift' },
    width: { type: 'number', label: 'Maximale Breite (px)', min: 200, max: 1400 },
  },
  defaultProps: { imageUrl: '', alt: '', caption: '', width: 720 },
  render: ImageBlock,
}

/* ================================================================== */
/*  10. TEXT BLOCK                                                     */
/* ================================================================== */

type TextBlockProps = { heading: string; body: string }

const TextBlock = ({ heading, body }: TextBlockProps) => (
  <section style={{ maxWidth: 780, margin: '0 auto', padding: '28px 24px' }}>
    {heading ? <h2 style={{ fontSize: 26, margin: '0 0 12px' }}>{heading}</h2> : null}
    <div style={{ lineHeight: 1.75, color: '#333b46', fontSize: 16.5 }} dangerouslySetInnerHTML={{ __html: body ?? '' }} />
  </section>
)

export const TextBlockConfig: ComponentConfig<TextBlockProps> = {
  label: 'Text',
  fields: {
    heading: { type: 'text', label: 'Überschrift (optional)' },
    body: { type: 'textarea', label: 'Textinhalt (HTML erlaubt)' },
  },
  defaultProps: {
    heading: 'Ihre Versorgung',
    body: '<p>Wir sind Ihr berufsständisches Versorgungswerk.</p>',
  },
  render: TextBlock,
}

/* ================================================================== */
/*  11. COOKIE BANNER — dynamisch, CSS-only dismissbar                 */
/* ================================================================== */

type CookieBannerProps = { text: string; acceptLabel: string; linkLabel: string; linkHref: string; position: string }

/**
 * Dismiss ohne JavaScript: ein unsichtbares `<input type="checkbox">` +
 * `:checked + .pp-cookie-bar { display:none }`. Damit bleibt FR-402/NFR-401
 * gewahrt (kein eigenes Client-JS auf der Public-Seite).
 */
const CookieBanner = ({ text, acceptLabel, linkLabel, linkHref, position }: CookieBannerProps) => (
  <div className="pp-cookie">
    <input id="pp-cookie-accept" type="checkbox" style={{ display: 'none' }} />
    <div
      className="pp-cookie-bar"
      style={{
        position: position === 'top' ? 'sticky' : 'sticky',
        top: 0,
        bottom: position === 'bottom' ? 0 : undefined,
        display: 'flex',
        gap: 18,
        alignItems: 'center',
        background: '#1c1f23',
        color: '#fff',
        padding: '12px 24px',
        fontSize: 13.5,
        zIndex: 60,
      }}
    >
      <span>{text}</span>
      <a href={linkHref} style={{ color: '#9ec1ff', marginLeft: 'auto', whiteSpace: 'nowrap' }}>
        {linkLabel}
      </a>
      <label
        htmlFor="pp-cookie-accept"
        style={{ background: '#fff', color: '#1c1f23', padding: '8px 16px', borderRadius: 6, fontWeight: 700, cursor: 'pointer', whiteSpace: 'nowrap' }}
      >
        {acceptLabel}
      </label>
    </div>
    <style>{`.pp-cookie input:checked ~ .pp-cookie-bar { display: none !important; }`}</style>
  </div>
)

export const CookieBannerConfig: ComponentConfig<CookieBannerProps> = {
  label: 'Cookie-Banner',
  fields: {
    text: { type: 'textarea', label: 'Hinweistext' },
    acceptLabel: { type: 'text', label: 'Akzeptieren-Button' },
    linkLabel: { type: 'text', label: 'Datenschutz-Linktext' },
    linkHref: { type: 'text', label: 'Datenschutz-Link' },
    position: {
      type: 'radio',
      label: 'Position',
      options: [
        { label: 'oben (sticky)', value: 'top' },
        { label: 'unten (sticky)', value: 'bottom' },
      ],
    },
  },
  defaultProps: {
    text: 'Diese Website verwendet Cookies, um Ihnen die bestmögliche Nutzung zu ermöglichen.',
    acceptLabel: 'Verstanden',
    linkLabel: 'Datenschutzerklärung',
    linkHref: '/datenschutz',
    position: 'bottom',
  },
  render: CookieBanner,
}
