import type { Block } from 'payload'

/**
 * ============================================================
 *  DIESELBEN 8 ELEMENTE — aber als PAYLOAD-BLOCKS
 * ============================================================
 *
 * Vergleiche diese Datei mit V1 (`editor-puck-only/src/lib/puck-config.tsx`):
 *
 *   V1 (Puck)            — `render` UND `fields` in EINER Definition
 *   V2 (Payload Blocks)  — nur `fields`; die Darstellung steht getrennt
 *                          in `src/app/(frontend)/page.tsx` → zwei Stellen
 *
 * Genau das ist der Bruch: hier entsteht kein Editor, sondern ein FORMULAR.
 * Der Redakteur sieht "Überschrift-Text / Ebene" — nicht die Überschrift.
 */

/* ---------- 1. Überschrift (statisch) ---------- */
export const HeadingBlock: Block = {
  slug: 'heading',
  labels: { singular: 'Überschrift', plural: 'Überschriften' },
  fields: [
    { name: 'text', type: 'text', label: 'Überschrift-Text', required: true, defaultValue: 'Neue Überschrift' },
    {
      name: 'level',
      type: 'select',
      label: 'Ebene',
      defaultValue: 'h2',
      options: [
        { label: 'H2', value: 'h2' },
        { label: 'H3', value: 'h3' },
      ],
    },
  ],
}

/* ---------- 2. Text (statisch) ---------- */
export const TextBlock: Block = {
  slug: 'text',
  labels: { singular: 'Text', plural: 'Texte' },
  fields: [
    {
      name: 'body',
      type: 'textarea',
      label: 'Textinhalt',
      defaultValue: 'Hier steht der Text.',
      admin: { description: 'In V1 wäre dieses Feld direkt auf der Seite anklickbar.' },
    },
  ],
}

/* ---------- 3. Bild (statisch) ---------- */
export const ImageBlock: Block = {
  slug: 'image',
  labels: { singular: 'Bild', plural: 'Bilder' },
  fields: [
    { name: 'image', type: 'upload', relationTo: 'media', label: 'Bild' },
    { name: 'alt', type: 'text', label: 'Alternativtext (WCAG-Pflicht)' },
    { name: 'caption', type: 'text', label: 'Bildunterschrift' },
  ],
}

/* ---------- 4. Galerie (statisch) ---------- */
export const GalleryBlock: Block = {
  slug: 'gallery',
  labels: { singular: 'Galerie', plural: 'Galerien' },
  fields: [
    {
      name: 'images',
      type: 'array',
      label: 'Bilder',
      minRows: 1,
      maxRows: 12,
      fields: [
        { name: 'image', type: 'upload', relationTo: 'media', label: 'Datei', required: true },
        { name: 'alt', type: 'text', label: 'Alternativtext', required: true },
      ],
    },
  ],
}

/* ---------- 5. Dropdown / Select (dynamisch) ---------- */
export const DropdownBlock: Block = {
  slug: 'dropdown',
  labels: { singular: 'Dropdown', plural: 'Dropdowns' },
  fields: [
    { name: 'label', type: 'text', label: 'Beschriftung', defaultValue: 'Ihre Auswahl' },
    {
      name: 'options',
      type: 'array',
      label: 'Optionen',
      minRows: 1,
      fields: [
        { name: 'label', type: 'text', label: 'Anzeigetext', required: true },
        { name: 'value', type: 'text', label: 'Wert', required: true },
      ],
    },
  ],
}

/* ---------- 6. Liste (dynamisch, Repeater) ---------- */
export const ListBlock: Block = {
  slug: 'list',
  labels: { singular: 'Liste', plural: 'Listen' },
  fields: [
    {
      name: 'ordered',
      type: 'radio',
      label: 'Listenart',
      defaultValue: 'unordered',
      options: [
        { label: 'Aufzählung (Bullets)', value: 'unordered' },
        { label: 'Nummeriert', value: 'ordered' },
      ],
    },
    {
      name: 'items',
      type: 'array',
      label: 'Einträge',
      minRows: 1,
      fields: [{ name: 'text', type: 'text', label: 'Eintrag', required: true }],
    },
  ],
}

/* ---------- 7. Tabs (dynamisch — der A-01-Fall) ---------- */
export const TabsBlock: Block = {
  slug: 'tabs',
  labels: { singular: 'Tabs (Navigation)', plural: 'Tabs' },
  fields: [
    {
      name: 'tabs',
      type: 'array',
      label: 'Reiter',
      minRows: 1,
      fields: [
        { name: 'label', type: 'text', label: 'Beschriftung', required: true },
        { name: 'href', type: 'text', label: 'Ziel-Link', required: true },
      ],
    },
  ],
}

/* ---------- 8. Accordion (dynamisch) ---------- */
export const AccordionBlock: Block = {
  slug: 'accordion',
  labels: { singular: 'Accordion', plural: 'Accordions' },
  fields: [
    { name: 'title', type: 'text', label: 'Überschrift', required: true, defaultValue: 'Häufige Frage' },
    { name: 'content', type: 'textarea', label: 'Inhalt' },
    {
      name: 'open',
      type: 'radio',
      label: 'Standardzustand',
      defaultValue: 'closed',
      options: [
        { label: 'Zugeklappt', value: 'closed' },
        { label: 'Offen', value: 'open' },
      ],
    },
  ],
}

/** Alle 8 — identisches Set wie V1 und V3, fairer Vergleich. */
export const allBlocks = [
  HeadingBlock,
  TextBlock,
  ImageBlock,
  GalleryBlock,
  DropdownBlock,
  ListBlock,
  TabsBlock,
  AccordionBlock,
]
