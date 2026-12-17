import type { CollectionConfig } from 'payload'
import { allBlocks } from '../blocks'

/**
 * V2: dieselbe Collection-Form wie P1, aber mit dem vollen 8-Elemente-Set.
 * Der Redakteur öffnet eine Seite und sieht ein `layout`-Blocks-Feld.
 */
export const Pages: CollectionConfig = {
  slug: 'pages',
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'slug', 'updatedAt'],
    description:
      'V2: Blöcke sind eine sortierbare Liste von Formularen. Kein In-Place-Editing — das ist FR-301.',
  },
  access: { read: () => true },
  fields: [
    { name: 'title', type: 'text', label: 'Seitentitel', required: true },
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
      blocks: allBlocks,
      admin: {
        description:
          'Statische und dynamische Elemente gemischt. Verschachtelung/Spalten sind hier nicht möglich (FR-201 gilt nur für Puck).',
      },
    },
  ],
}
