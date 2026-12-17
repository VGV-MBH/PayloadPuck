import type { Config, PuckComponent } from '@puckeditor/core'

/**
 * ============================================================
 *  DIE 8 ELEMENTE — identisches Set in allen drei Cockpits
 * ============================================================
 *
 * Ein Puck-Block ist ZWEI Dinge in einer Definition:
 *   1. `render`  — die Komponente, die auf der Seite erscheint
 *   2. `fields`  — die Felder im rechten Bearbeitungs-Panel
 *
 * Genau hier liegt der Unterschied zu Payload-Blocks (siehe P1): dort gibt es
 * nur `fields`, und die Darstellung schreibt man getrennt in einer page.tsx.
 * Puck hat beides an einem Ort — deshalb driftet es nicht auseinander.
 *
 * WICHTIG (Puck-Typisierung): `render` bekommt nicht nur deine Props, sondern
 * auch Puck-eigene (`puck`, `id`, `dispatch`). Deshalb muss der Parameter-Typ
 * `WithId<WithPuckProps<Props>>` sein — sonst schlägt tsc fehl. Am einfachsten
 * ist die Annotation des Props-Typs und `PuckComponent<Props>` als Render-Typ.
 */

const card: React.CSSProperties = {
  border: '1px solid #e3e6ea',
  borderRadius: 10,
  padding: '18px 20px',
  marginBottom: 16,
  background: '#fff',
}

/* ---------- 1. Überschrift (statisch) ---------- */
type HeadingProps = { level: 'h2' | 'h3'; text: string }
const Heading: PuckComponent<HeadingProps> = ({ level, text }) => {
  const Tag = level ?? 'h2'
  return <Tag style={{ margin: '0 0 8px' }}>{text}</Tag>
}

/* ---------- 2. Text (statisch) ---------- */
type TextProps = { body: string }
const Text: PuckComponent<TextProps> = ({ body }) => (
  <p
    style={{ margin: '0 0 8px', lineHeight: 1.65, color: '#344054' }}
    dangerouslySetInnerHTML={{ __html: body ?? '' }}
  />
)

/* ---------- 3. Bild (statisch) ---------- */
type ImageProps = { src: string; alt: string; caption?: string }
const Image: PuckComponent<ImageProps> = ({ src, alt, caption }) => (
  <figure style={{ margin: '0 0 16px' }}>
    {src ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={src} alt={alt ?? ''} style={{ maxWidth: '100%', borderRadius: 8 }} />
    ) : (
      <div
        style={{
          height: 160,
          background: '#e3e6ea',
          borderRadius: 8,
          display: 'grid',
          placeItems: 'center',
          color: '#667085',
        }}
      >
        Kein Bild gewählt
      </div>
    )}
    {caption ? (
      <figcaption style={{ fontSize: 13, color: '#667085', marginTop: 6 }}>{caption}</figcaption>
    ) : null}
  </figure>
)

/* ---------- 4. Galerie (statisch) ---------- */
type GalleryProps = { images?: { url: string; alt: string }[] }
const Gallery: PuckComponent<GalleryProps> = ({ images }) => (
  <div
    style={{
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))',
      gap: 12,
      marginBottom: 16,
    }}
  >
    {(images ?? []).map((img, i) => (
      <figure key={i} style={{ margin: 0 }}>
        {img.url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={img.url} alt={img.alt ?? ''} style={{ width: '100%', borderRadius: 8 }} />
        ) : (
          <div style={{ height: 100, background: '#e3e6ea', borderRadius: 8 }} />
        )}
      </figure>
    ))}
  </div>
)

/* ---------- 5. Dropdown / Select (dynamisch) ---------- */
type DropdownProps = { label: string; options?: { label: string; value: string }[]; value?: string }
const Dropdown: PuckComponent<DropdownProps> = ({ label, options, value }) => (
  <div style={{ ...card, maxWidth: 420 }}>
    <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>{label}</label>
    <select
      defaultValue={value}
      style={{
        width: '100%',
        padding: '9px 10px',
        borderRadius: 8,
        border: '1px solid #cdd3da',
        fontSize: 15,
      }}
    >
      {(options ?? []).map((o, i) => (
        <option key={i} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  </div>
)

/* ---------- 6. Liste (dynamisch, Repeater) ---------- */
type ListProps = { items?: { text: string }[]; ordered?: string }
const List: PuckComponent<ListProps> = ({ items, ordered }) => {
  const Tag = ordered === 'ordered' ? 'ol' : 'ul'
  return (
    <Tag style={{ margin: '0 0 16px', paddingLeft: 24, lineHeight: 1.7 }}>
      {(items ?? []).map((it, i) => (
        <li key={i}>{it.text}</li>
      ))}
    </Tag>
  )
}

/* ---------- 7. Tabs (dynamisch — der A-01-Fall) ---------- */
type TabsProps = { tabs?: { label: string; href: string }[] }
const Tabs: PuckComponent<TabsProps> = ({ tabs }) => (
  <nav aria-label="Abschnittsnavigation" style={{ marginBottom: 16 }}>
    <ul
      style={{
        display: 'flex',
        gap: 6,
        listStyle: 'none',
        padding: 0,
        margin: 0,
        borderBottom: '2px solid #e3e6ea',
      }}
    >
      {(tabs ?? []).map((t, i) => (
        <li key={i}>
          <a
            href={t.href}
            style={{
              display: 'block',
              padding: '10px 16px',
              textDecoration: 'none',
              color: '#1c1f23',
              fontWeight: 600,
              borderBottom: i === 0 ? '2px solid #1c1f23' : '2px solid transparent',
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

/* ---------- 8. Accordion (dynamisch — <details>, kein Client-JS) ---------- */
type AccordionProps = { title: string; content: string; open?: string }
const Accordion: PuckComponent<AccordionProps> = ({ title, content, open }) => (
  // <details> gibt echte Interaktion mit NULL Client-JavaScript — wichtig,
  // weil technical-spec.md Client-JS für den Editor reserviert (FR-402/NFR-401).
  <details open={open === 'open'} style={card}>
    <summary style={{ fontWeight: 600, cursor: 'pointer' }}>{title}</summary>
    <div
      style={{ marginTop: 10, color: '#344054', lineHeight: 1.65 }}
      dangerouslySetInnerHTML={{ __html: content ?? '' }}
    />
  </details>
)

/**
 * ============================================================
 *  PUCK-KONFIGURATION
 * ============================================================
 * `categories` bestimmt die Gruppierung im linken "Elemente hinzufügen"-Panel.
 * Das ist die Stelle, die ein Redakteur zuerst sieht — hier entscheidet sich
 * Auffindbarkeit (Kriterium 4 im Bewertungsbogen).
 */
export const puckConfig: Config = {
  categories: {
    statisch: {
      title: 'Statische Elemente',
      components: ['Heading', 'Text', 'Image', 'Gallery'],
    },
    dynamisch: {
      title: 'Dynamische Elemente',
      components: ['Dropdown', 'List', 'Tabs', 'Accordion'],
    },
  },
  components: {
    Heading: {
      label: 'Überschrift',
      fields: {
        text: { type: 'text', label: 'Überschrift-Text' },
        level: {
          type: 'select',
          label: 'Ebene',
          options: [
            { label: 'H2', value: 'h2' },
            { label: 'H3', value: 'h3' },
          ],
        },
      },
      defaultProps: { text: 'Neue Überschrift', level: 'h2' },
      render: Heading,
    },

    Text: {
      label: 'Text',
      fields: {
        body: { type: 'textarea', label: 'Textinhalt' },
      },
      defaultProps: { body: 'Hier steht der Text. Klicken Sie auf das Element, um ihn zu ändern.' },
      render: Text,
    },

    Image: {
      label: 'Bild',
      fields: {
        src: { type: 'text', label: 'Bild-URL' },
        alt: { type: 'text', label: 'Alternativtext (WCAG-Pflicht)' },
        caption: { type: 'text', label: 'Bildunterschrift' },
      },
      defaultProps: { src: '', alt: '', caption: '' },
      render: Image,
    },

    Gallery: {
      label: 'Galerie',
      fields: {
        images: {
          type: 'array',
          label: 'Bilder',
          arrayFields: {
            url: { type: 'text', label: 'Bild-URL' },
            alt: { type: 'text', label: 'Alternativtext' },
          },
          defaultItemProps: { url: '', alt: '' },
          getItemSummary: (item: { url?: string; alt?: string }, i?: number) =>
            item?.alt || `Bild ${(i ?? 0) + 1}`,
        },
      },
      defaultProps: { images: [] },
      render: Gallery,
    },

    Dropdown: {
      label: 'Dropdown',
      fields: {
        label: { type: 'text', label: 'Beschriftung' },
        value: { type: 'text', label: 'Vorauswahl (Wert)' },
        options: {
          type: 'array',
          label: 'Optionen',
          arrayFields: {
            label: { type: 'text', label: 'Anzeigetext' },
            value: { type: 'text', label: 'Wert' },
          },
          defaultItemProps: { label: 'Neue Option', value: 'neu' },
          getItemSummary: (item: { label?: string }, i?: number) =>
            item?.label || `Option ${(i ?? 0) + 1}`,
        },
      },
      defaultProps: {
        label: 'Ihre Auswahl',
        value: '',
        options: [
          { label: 'Mitgliedschaft', value: 'mitgliedschaft' },
          { label: 'Beiträge', value: 'beitraege' },
        ],
      },
      render: Dropdown,
    },

    List: {
      label: 'Liste',
      fields: {
        ordered: {
          type: 'radio',
          label: 'Listenart',
          options: [
            { label: 'Aufzählung (Bullets)', value: '' },
            { label: 'Nummeriert', value: 'ordered' },
          ],
        },
        items: {
          type: 'array',
          label: 'Einträge',
          arrayFields: { text: { type: 'text', label: 'Eintrag' } },
          defaultItemProps: { text: 'Neuer Eintrag' },
          getItemSummary: (item: { text?: string }, i?: number) =>
            item?.text || `Eintrag ${(i ?? 0) + 1}`,
        },
      },
      defaultProps: { ordered: '', items: [{ text: 'Erster Eintrag' }] },
      render: List,
    },

    Tabs: {
      label: 'Tabs (Navigation)',
      fields: {
        tabs: {
          type: 'array',
          label: 'Reiter',
          arrayFields: {
            label: { type: 'text', label: 'Beschriftung' },
            href: { type: 'text', label: 'Ziel-Link' },
          },
          defaultItemProps: { label: 'Neuer Reiter', href: '/neue-seite' },
          getItemSummary: (item: { label?: string }, i?: number) =>
            item?.label || `Reiter ${(i ?? 0) + 1}`,
        },
      },
      defaultProps: {
        tabs: [
          { label: 'Startseite', href: '/' },
          { label: 'Mitgliedschaft', href: '/mitgliedschaft' },
        ],
      },
      render: Tabs,
    },

    Accordion: {
      label: 'Accordion',
      fields: {
        title: { type: 'text', label: 'Überschrift' },
        content: { type: 'textarea', label: 'Inhalt' },
        open: {
          type: 'radio',
          label: 'Standardzustand',
          options: [
            { label: 'Zugeklappt', value: '' },
            { label: 'Offen', value: 'open' },
          ],
        },
      },
      defaultProps: { title: 'Häufige Frage', content: 'Antwort hier.', open: '' },
      render: Accordion,
    },
  },
}

/** Initialinhalt: zeigt sofort alle 8 Elemente, damit nichts gesucht werden muss. */
export const initialData = {
  root: { props: { title: 'Cockpit V1' } },
  content: [
    { type: 'Heading', props: { id: 'h1', text: 'Willkommen beim Versorgungswerk', level: 'h2' } },
    {
      type: 'Text',
      props: {
        id: 't1',
        body: '<strong>Klicken Sie auf diesen Text</strong> — er wird direkt an Ort und Stelle bearbeitbar. Das ist FR-301.',
      },
    },
    {
      type: 'Tabs',
      props: {
        id: 'tabs1',
        tabs: [
          { label: 'Startseite', href: '/' },
          { label: 'Mitgliedschaft', href: '/mitgliedschaft' },
          { label: 'Beiträge', href: '/beitraege' },
        ],
      },
    },
    { type: 'Image', props: { id: 'img1', src: '', alt: 'Beispielbild', caption: 'Ein Beispielbild' } },
    {
      type: 'Gallery',
      props: {
        id: 'gal1',
        images: [
          { url: '', alt: 'Bild A' },
          { url: '', alt: 'Bild B' },
          { url: '', alt: 'Bild C' },
        ],
      },
    },
    {
      type: 'Dropdown',
      props: {
        id: 'dd1',
        label: 'Ihre Auswahl',
        value: '',
        options: [
          { label: 'Mitgliedschaft', value: 'mitgliedschaft' },
          { label: 'Beiträge', value: 'beitraege' },
        ],
      },
    },
    { type: 'List', props: { id: 'l1', ordered: '', items: [{ text: 'Erster Eintrag' }, { text: 'Zweiter Eintrag' }] } },
    { type: 'Accordion', props: { id: 'a1', title: 'Häufige Frage', content: 'Die Antwort steht hier.', open: 'open' } },
  ],
}
