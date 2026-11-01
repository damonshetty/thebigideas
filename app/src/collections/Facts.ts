import type { CollectionConfig, Where } from 'payload'
import { isStaff, staffOnly, adminOnly } from '../lib/access'
import { CRITERIA } from './Ideas'
import { logStatus } from './People'
export const Facts: CollectionConfig = {
  slug: 'facts',
  admin: { useAsTitle: 'field', group: 'Evidence', defaultColumns: ['idea', 'field', 'supports', 'status', 'checkedOn'], listSearchableFields: ['field', 'value', 'sourceUrl'],
    description: 'Add one fact per row. Copy the wording or figure exactly as the source states it, and set the checked-on date.' },
  access: {
    // Only confirmed facts are public
    // Public: confirmed facts on published ideas only. Facts on draft ideas (e.g. research imports) are staff-only.
    read: ({ req }) => (isStaff(req.user as any) ? true : ({ and: [{ status: { equals: 'confirmed' } }, { 'idea.status': { equals: 'published' } }] } as Where)),
    create: staffOnly, update: staffOnly, delete: adminOnly,
  },
  fields: [
    { name: 'idea', type: 'relationship', relationTo: 'ideas', required: true, index: true },
    { name: 'field', type: 'text', required: true, admin: { description: 'What this fact states, e.g. "users_worldwide".' } },
    { name: 'kind', type: 'select', required: true, defaultValue: 'impact', options: [
      { label: 'Impact fact (can feed the score)', value: 'impact' }, { label: 'Downside (shown, never scored)', value: 'downside' } ] },
    { name: 'supports', type: 'select', options: [...CRITERIA], admin: { description: 'Which scoring criterion this fact supports. Not allowed for downsides.', condition: (d) => d?.kind !== 'downside' } },
    { type: 'row', fields: [{ name: 'value', type: 'text' }, { name: 'unit', type: 'text' }] },
    { name: 'sourceUrl', type: 'text', required: true, admin: { description: 'Official or primary page (not Wikipedia). Must start with https://' },
      validate: (v: any) => (/^https?:\/\//i.test(String(v || '')) ? true : 'Enter a full http(s) URL') },
    { name: 'sourceType', type: 'select', required: true, options: ['official', 'primary', 'secondary', 'lead'],
      admin: { description: 'official = the responsible body; primary = the original document; secondary = a reliable summary of either (e.g. IEEE History Center wiki at ethw.org); lead = pointer only (never confirmed).' } },
    { name: 'checkedOn', type: 'date', required: true, defaultValue: () => new Date().toISOString().slice(0, 10),
      admin: { date: { pickerAppearance: 'dayOnly', displayFormat: 'd MMM yyyy' }, description: 'The day you opened the source and saw this fact. Defaults to today; change it if you checked earlier.' } },
    { name: 'verifiedBy', type: 'text' },
    { name: 'confirmedBy', type: 'relationship', relationTo: 'users', admin: { readOnly: true } },
    { name: 'confirmedAt', type: 'date', admin: { readOnly: true } },
    { name: 'confirmNote', type: 'text', admin: { readOnly: true } },
    { name: 'sourceNote', type: 'text', admin: { description: 'Researcher caveat on the source, kept verbatim (e.g. "not jet-specific").' } },
    { name: 'importKey', type: 'text', unique: true, index: true, admin: { readOnly: true, description: 'Set by the research importer so re-runs do not duplicate.' } },
    { name: 'status', type: 'select', required: true, defaultValue: 'unconfirmed', options: ['confirmed', 'contradicted', 'unconfirmed'] },
  ],
  hooks: {
    afterChange: [logStatus('facts', 'status')],
    beforeValidate: [({ data }) => {
      if (data?.sourceType === 'lead' && data?.status === 'confirmed')
        throw new Error('A lead (aggregator/Wikipedia) cannot be a confirmed fact. Confirm it from an official or primary source.')
      if (data?.kind === 'downside') data.supports = null // downsides never feed the score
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
    { name: 'checkedAgainst', type: 'textarea' },
    { name: 'checkedOn', type: 'date' },
    { name: 'importKey', type: 'text', unique: true, index: true, admin: { readOnly: true } },
  ],
}
