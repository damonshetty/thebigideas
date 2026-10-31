import type { CollectionConfig } from 'payload'
import { isStaff, staffOnly, adminOnly } from '../lib/access'
import { CRITERIA } from './Ideas'
export const Facts: CollectionConfig = {
  slug: 'facts',
  admin: { useAsTitle: 'field', group: 'Evidence', defaultColumns: ['idea', 'field', 'value', 'status', 'checkedOn'] },
  access: {
    // Only confirmed facts are public
    read: ({ req }) => (isStaff(req.user as any) ? true : { status: { equals: 'confirmed' } }),
    create: staffOnly, update: staffOnly, delete: adminOnly,
  },
  fields: [
    { name: 'idea', type: 'relationship', relationTo: 'ideas', required: true, index: true },
    { name: 'field', type: 'text', required: true, admin: { description: 'What this fact states, e.g. "users_worldwide".' } },
    { name: 'supports', type: 'select', options: [...CRITERIA], admin: { description: 'Which scoring criterion this fact supports.' } },
    { type: 'row', fields: [{ name: 'value', type: 'text', required: true }, { name: 'unit', type: 'text' }] },
    { name: 'sourceUrl', type: 'text', required: true },
    { name: 'sourceType', type: 'select', required: true, options: ['official', 'primary', 'lead'] },
    { name: 'checkedOn', type: 'date', required: true },
    { name: 'verifiedBy', type: 'text' },
    { name: 'status', type: 'select', required: true, defaultValue: 'unconfirmed', options: ['confirmed', 'contradicted', 'unconfirmed'] },
  ],
  hooks: {
    beforeValidate: [({ data }) => {
      if (data?.sourceType === 'lead' && data?.status === 'confirmed')
        throw new Error('A lead (aggregator/Wikipedia) cannot be a confirmed fact. Confirm it from an official or primary source.')
      return data
    }],
  },
}
export const Leads: CollectionConfig = {
  slug: 'leads',
  admin: { useAsTitle: 'note', group: 'Evidence' },
  access: { read: staffOnly, create: staffOnly, update: staffOnly, delete: adminOnly },
  fields: [
    { name: 'idea', type: 'relationship', relationTo: 'ideas' },
    { name: 'note', type: 'text', required: true },
    { name: 'url', type: 'text' },
    { name: 'outcome', type: 'select', defaultValue: 'unconfirmed', options: ['confirmed', 'contradicted', 'unconfirmed'] },
  ],
}
