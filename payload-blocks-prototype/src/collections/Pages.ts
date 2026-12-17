import type { CollectionConfig } from 'payload'
import { CtaBlock, GalleryBlock, HeroBlock } from '../blocks'

/**
 * The collection that carries the `blocks` field. Opening a page in the admin
 * shows a "Inhaltsblöcke" field where the editor adds Hero/CTA/Gallery entries.
 */
export const Pages: CollectionConfig = {
  slug: 'pages',
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'slug', 'updatedAt'],
    description:
      'P1-Prototyp: Blöcke sind eine sortierbare Liste von Formularen — kein visuelles Layout.',
  },
  access: {
    read: () => true,
  },
  fields: [
    {
      name: 'title',
      type: 'text',
      label: 'Seitentitel',
      required: true,
    },
    {
      name: 'slug',
      type: 'text',
      label: 'Pfad',
      required: true,
      unique: true,
      admin: { description: 'z. B. /startseite' },
    },
    {
      name: 'layout',
      type: 'blocks',
      label: 'Inhaltsblöcke',
      blocks: [HeroBlock, CtaBlock, GalleryBlock],
      admin: {
        description:
          'Blöcke werden als Liste untereinander gerendert und per Griff/Pfeiltasten sortiert. ' +
          'Verschachtelung oder Spalten sind hier nicht möglich (FR-201 gilt nur für Puck).',
      },
    },
  ],
}
