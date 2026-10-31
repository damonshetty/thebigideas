import type { CollectionConfig } from 'payload'
import { adminOnly, publishedOrStaff } from '../lib/access'
export const Categories: CollectionConfig = {
  slug: 'categories',
  admin: { useAsTitle: 'name', group: 'Catalogue', defaultColumns: ['name', 'slug', 'kind', 'status'] },
  access: { read: publishedOrStaff('status', ['live']), create: adminOnly, update: adminOnly, delete: adminOnly },
  fields: [
    { name: 'name', type: 'text', required: true },
    { name: 'slug', type: 'text', required: true, unique: true, index: true },
    { name: 'kind', type: 'select', defaultValue: 'scored', options: [
      { label: 'Scored (Big Ideas Score)', value: 'scored' },
      { label: 'New Ideas (People’s votes only)', value: 'new-ideas' } ] },
    { name: 'parent', type: 'relationship', relationTo: 'categories' },
    { name: 'description', type: 'textarea' },
    { name: 'objectivity', type: 'select', options: ['high', 'medium', 'low'], admin: { description: 'How objectively this category can be scored.' } },
    { name: 'activeMethodVersion', type: 'relationship', relationTo: 'method-versions' },
    { name: 'order', type: 'number', defaultValue: 100 },
    { name: 'status', type: 'select', defaultValue: 'draft', options: ['draft', 'live'], required: true },
  ],
}
