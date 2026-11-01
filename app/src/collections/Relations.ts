import type { CollectionConfig } from 'payload'
import { adminOnly, isStaff, staffOnly } from '../lib/access'
import { logStatus } from './People'
const httpUrl = (v: unknown) => !v || /^https?:\/\//i.test(String(v)) || 'Must be an http(s) URL'
/** "Built on" family tree: directed links between ideas. Leads (e.g. from Wikidata P144) are never public; only confirmed links with a source show. */
export const IdeaLinks: CollectionConfig = {
  slug: 'idea-links',
  admin: { group: 'Catalogue', defaultColumns: ['from', 'relation', 'to', 'status', 'isExample'], description: 'FROM idea ⟶ relation ⟶ TO idea, e.g. "Penicillin" built on "Germ theory". Only confirmed links with an official or primary source are shown.' },
  access: { read: ({ req }) => (isStaff(req.user as any) ? true : { status: { equals: 'confirmed' } }), create: staffOnly, update: staffOnly, delete: adminOnly },
  fields: [
    { name: 'from', type: 'relationship', relationTo: 'ideas', required: true, index: true, admin: { description: 'The newer idea.' } },
    { name: 'relation', type: 'select', required: true, options: [
      { label: 'built on', value: 'built_on' }, { label: 'improved on', value: 'improved_on' }, { label: 'combined', value: 'combined' },
      { label: 'inspired by', value: 'inspired_by' }, { label: 'made possible by', value: 'enabled_by' }] },
    { name: 'to', type: 'relationship', relationTo: 'ideas', required: true, index: true, admin: { description: 'The earlier idea it depends on.' } },
    { name: 'note', type: 'text', maxLength: 200, admin: { description: 'In our own words, what the source says.' } },
    { name: 'sourceUrl', type: 'text', validate: httpUrl },
    { name: 'sourceTitle', type: 'text' },
    { name: 'checkedOn', type: 'date' },
    { name: 'leadFrom', type: 'text', admin: { description: 'Where the lead came from (e.g. Wikidata P144). Leads are never published as sources.' } },
    { name: 'status', type: 'select', defaultValue: 'lead', required: true, options: ['lead', 'confirmed', 'hidden'] },
    { name: 'isExample', type: 'checkbox', defaultValue: false },
  ],
  hooks: { beforeValidate: [({ data }: any) => {
    if (data?.from && data?.to && String(data.from?.id ?? data.from) === String(data.to?.id ?? data.to)) throw new Error('An idea cannot link to itself.')
    if (data?.status === 'confirmed' && !(data.sourceUrl && data.checkedOn)) throw new Error('A confirmed link needs a source URL and a checked-on date.')
    return data
  }] },
}
/** For / Against panel. Sourced points (staff) need a confirmed fact or a source + checked date. Opinion points come from members and are always pre-moderated. */
export const Arguments: CollectionConfig = {
  slug: 'arguments',
  admin: { group: 'People’s layer', useAsTitle: 'text', defaultColumns: ['idea', 'side', 'kind', 'status', 'text'] },
  access: { read: ({ req }) => (isStaff(req.user as any) ? true : { status: { equals: 'published' } }), create: staffOnly, update: staffOnly, delete: adminOnly },
  fields: [
    { name: 'idea', type: 'relationship', relationTo: 'ideas', required: true, index: true },
    { name: 'side', type: 'select', required: true, options: [{ label: 'For', value: 'for' }, { label: 'Against', value: 'against' }] },
    { name: 'kind', type: 'select', required: true, defaultValue: 'opinion', options: [{ label: 'Sourced fact', value: 'sourced' }, { label: 'Opinion (member)', value: 'opinion' }] },
    { name: 'text', type: 'textarea', required: true, maxLength: 280 },
    { name: 'fact', type: 'relationship', relationTo: 'facts', admin: { condition: (d) => d.kind === 'sourced' } },
    { name: 'sourceUrl', type: 'text', validate: httpUrl, admin: { condition: (d) => d.kind === 'sourced' } },
    { name: 'sourceTitle', type: 'text', admin: { condition: (d) => d.kind === 'sourced' } },
    { name: 'checkedOn', type: 'date', admin: { condition: (d) => d.kind === 'sourced' } },
    { name: 'user', type: 'relationship', relationTo: 'users', admin: { readOnly: true } },
    { name: 'authorName', type: 'text', admin: { readOnly: true } },
    { name: 'status', type: 'select', defaultValue: 'pending', required: true, options: ['pending', 'published', 'rejected', 'hidden'] },
    { name: 'isExample', type: 'checkbox', defaultValue: false },
  ],
  hooks: { afterChange: [logStatus('arguments', 'status')] },
}
