import type { CollectionConfig } from 'payload'

/**
 * ============================================================
 *  MULTISITE — ein Payload, viele Versorgungswerke
 * ============================================================
 *
 * Genau das ist der Kern von PayloadPuck: 5–20 unabhängige
 * Versorgungswerk-Websites aus EINER Instanz (FR-101).
 *
 * Eine `tenants`-Collection beschreibt jede Marke/das jedes Werk.
 * Die `pages`-Collection (vom Puck-Plugin generiert) bekommt per
 * `additionalFields` ein Pflichtfeld `tenant` — dadurch gehört jede
 * Seite genau einem Werk.
 *
 * Isolation erfolgt über Access-Control, nicht über getrennte
 * Datenbanken (FR-102/FR-103): ein Redakteur darf ausschließlich
 * Seiten seines eigenen `tenant` sehen und schreiben.
 */
export const Tenants: CollectionConfig = {
  slug: 'tenants',
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'domain', 'createdAt'],
    description: 'Jedes Versorgungswerk ist ein eigener Mandant.',
  },
  access: {
    read: () => true,
    create: ({ req }) => Boolean(req.user),
    update: ({ req }) => Boolean(req.user),
    delete: ({ req }) => Boolean(req.user),
  },
  fields: [
    { name: 'name', type: 'text', label: 'Name des Versorgungswerks', required: true },
    {
      name: 'slug',
      type: 'text',
      label: 'Kürzel (URL)',
      required: true,
      unique: true,
      admin: { description: 'z. B. avn — wird zum Pfadpräfix /avn/…' },
    },
    { name: 'domain', type: 'text', label: 'Produktiv-Domain', admin: { description: 'z. B. www.apvn.de' } },
    { name: 'logoUrl', type: 'text', label: 'Logo-URL' },
    { name: 'primaryColor', type: 'text', label: 'Primärfarbe (HEX)', defaultValue: '#0b4a8f' },
  ],
}
