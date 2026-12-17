import type { Block } from 'payload'

/**
 * The three blocks from the user's question ("Hero, Call-to-Action, Gallery"),
 * defined as Payload `type: 'blocks'` entries.
 *
 * The point of P1: each of these becomes a FORM in the admin UI — a set of
 * labelled fields, not a rendered component. The admin never shows the hero;
 * it shows "Überschrift / Untertitel / Button-Label / Button-Ziel".
 */

export const HeroBlock: Block = {
  slug: 'hero',
  labels: { singular: 'Hero', plural: 'Hero-Blöcke' },
  fields: [
    {
      name: 'headline',
      type: 'text',
      label: 'Überschrift',
      required: true,
      defaultValue: 'Willkommen beim Versorgungswerk',
    },
    {
      name: 'subline',
      type: 'textarea',
      label: 'Untertitel',
    },
    {
      name: 'buttonLabel',
      type: 'text',
      label: 'Button-Beschriftung',
      defaultValue: 'Mehr erfahren',
    },
    {
      name: 'buttonHref',
      type: 'text',
      label: 'Button-Ziel (Pfad oder URL)',
      admin: { description: 'z. B. /mitgliedschaft oder https://example.test' },
    },
    {
      name: 'image',
      type: 'upload',
      relationTo: 'media',
      label: 'Hintergrundbild',
    },
  ],
}

export const CtaBlock: Block = {
  slug: 'cta',
  labels: { singular: 'Call-to-Action', plural: 'Call-to-Action-Blöcke' },
  fields: [
    {
      name: 'text',
      type: 'textarea',
      label: 'Text',
      required: true,
      defaultValue: 'Fragen zu Ihrer Mitgliedschaft? Rufen Sie uns an.',
    },
    {
      name: 'phone',
      type: 'text',
      label: 'Telefonnummer',
      admin: {
        description:
          'Wird als tel:-Link gerendert (öffnet auf Mobilgeräten die Telefon-App).',
      },
    },
    {
      name: 'email',
      type: 'email',
      label: 'E-Mail (optional)',
    },
    {
      name: 'buttonLabel',
      type: 'text',
      label: 'Button-Beschriftung',
      defaultValue: 'Jetzt anrufen',
    },
  ],
}

export const GalleryBlock: Block = {
  slug: 'gallery',
  labels: { singular: 'Galerie', plural: 'Galerie-Blöcke' },
  fields: [
    {
      name: 'items',
      type: 'array',
      label: 'Bilder',
      minRows: 1,
      maxRows: 5,
      fields: [
        {
          name: 'image',
          type: 'upload',
          relationTo: 'media',
          label: 'Datei',
          required: true,
        },
        {
          name: 'alt',
          type: 'text',
          label: 'Alternativtext (WCAG-Pflicht)',
          required: true,
        },
        {
          name: 'caption',
          type: 'text',
          label: 'Bildunterschrift',
        },
      ],
    },
  ],
}
