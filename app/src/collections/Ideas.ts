import type { CollectionConfig } from 'payload'
import { adminOnly, publishedOrStaff, staffOnly } from '../lib/access'
export const CRITERIA = ['reach', 'depth', 'longevity', 'enabling', 'recognition', 'originality'] as const
export const Ideas: CollectionConfig = {
  slug: 'ideas',
  admin: { useAsTitle: 'title', group: 'Catalogue', defaultColumns: ['title', 'type', 'status', 'isExample'] },
  access: { read: publishedOrStaff(), create: staffOnly, update: staffOnly, delete: adminOnly },
  fields: [
    { name: 'title', type: 'text', required: true },
    { name: 'slug', type: 'text', required: true, unique: true, index: true },
    { name: 'isExample', type: 'checkbox', defaultValue: false, admin: { description: 'EXAMPLE layout entry: not real data. Shown with a warning banner.' } },
    { name: 'type', type: 'select', required: true, options: ['invention', 'concept', 'business', 'social', 'scientific', 'user_submitted'] },
    { name: 'categories', type: 'relationship', relationTo: 'categories', hasMany: true, required: true },
    { name: 'summary', type: 'textarea', admin: { description: 'In our own words.' } },
    { name: 'aliases', type: 'array', fields: [{ name: 'name', type: 'text' }] },
    { type: 'row', fields: [
      { name: 'originDate', type: 'text' },
      { name: 'originDatePrecision', type: 'select', options: ['day', 'month', 'year', 'decade', 'century', 'approx'] },
      { name: 'originPlace', type: 'text' } ] },
    { name: 'credits', type: 'array', fields: [
      { name: 'name', type: 'text', required: true },
      { name: 'role', type: 'select', options: ['inventor', 'founder', 'team', 'discoverer', 'organisation'] },
      { name: 'sourceUrl', type: 'text' } ] },
    { name: 'wikidataQid', type: 'text' },
    { name: 'status', type: 'select', defaultValue: 'draft', required: true, options: ['draft', 'verified', 'published', 'hidden'] },
    { name: 'submission', type: 'relationship', relationTo: 'submissions', admin: { description: 'If promoted from a user submission.' } },
  ],
}
