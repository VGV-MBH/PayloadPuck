import type { CollectionConfig } from 'payload'

/**
 * Media collection so the Gallery and Hero blocks can carry a real upload
 * (`type: 'upload'` fields point here). Payload ships the file picker UI.
 */
export const Media: CollectionConfig = {
  slug: 'media',
  admin: {
    useAsTitle: 'filename',
  },
  access: {
    read: () => true,
  },
  upload: {
    staticDir: 'media',
    mimeTypes: ['image/*', 'application/pdf'],
  },
  fields: [
    {
      name: 'alt',
      type: 'text',
      label: 'Alternativtext',
    },
  ],
}
