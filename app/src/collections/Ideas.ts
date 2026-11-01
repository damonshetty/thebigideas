import type { CollectionConfig } from 'payload'
import { adminOnly, publishedOrStaff, staffOnly } from '../lib/access'
export const CRITERIA = ['reach', 'depth', 'longevity', 'enabling', 'recognition', 'originality'] as const
export const Ideas: CollectionConfig = {
  slug: 'ideas',
  admin: { useAsTitle: 'title', group: 'Catalogue', defaultColumns: ['title', 'type', 'status', 'isExample'],
    preview: (doc: any) => (doc?.slug ? `/idea/${doc.slug}?preview=1` : null) },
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
    { name: 'creditType', type: 'select', defaultValue: 'unknown', options: ['single', 'shared', 'disputed', 'unknown'],
      admin: { description: 'Shared = several originators credited by sources. Disputed = sources disagree; say so, do not pick a side.' } },
    { name: 'credits', type: 'array', admin: { description: 'Each originator needs an official or primary source. Credits without a source URL are never shown publicly.' }, fields: [
      { name: 'name', type: 'text', required: true },
      { name: 'role', type: 'select', options: ['inventor', 'co-inventor', 'founder', 'team', 'discoverer', 'organisation', 'contributor'] },
      { name: 'contribution', type: 'text', maxLength: 200, admin: { description: 'What the source says they did, in our own words.' } },
      { name: 'sourceUrl', type: 'text' },
      { name: 'sourceTitle', type: 'text' },
      { name: 'checkedOn', type: 'date' } ] },
    { name: 'wikidataQid', type: 'text' },
    { name: 'status', type: 'select', defaultValue: 'draft', required: true, options: ['draft', 'verified', 'published', 'hidden'] },
    { name: 'submission', type: 'relationship', relationTo: 'submissions', admin: { description: 'If promoted from a user submission.' } },
  ],
}
