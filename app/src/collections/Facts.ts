import { APIError, type CollectionConfig, type Where } from 'payload'
import { isStaff, staffOnly, adminOnly } from '../lib/access'
import { CRITERIA } from './Ideas'
import { logStatus } from './People'
export const Facts: CollectionConfig = {
  slug: 'facts',
  admin: { useAsTitle: 'field', group: 'Evidence', defaultColumns: ['idea', 'field', 'supports', 'status', 'checkedOn'], listSearchableFields: ['field', 'value', 'sourceUrl'],
    description: 'Add one fact per row. Copy the wording or figure exactly as the source states it, and set the checked-on date.' },
  access: {
        // Public: confirmed official/primary facts on published ideas only (Damon's rule: secondary and leads are staff-only). Facts on draft ideas (e.g. research imports) are staff-only.
    read: ({ req }) => (isStaff(req.user as any) ? true : ({ and: [{ status: { equals: 'confirmed' } }, { sourceType: { in: ['official', 'primary'] } }, { 'idea.status': { equals: 'published' } }] } as Where)),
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
      admin: { date: { pickerAppearance: 'dayOnly', displayFormat: 'd MMM yyyy' }, description: 'Researcher date: the day the source was opened and this fact seen. Kept as-is when staff confirm (confirmation time is in Confirmed at).' } },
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
    beforeChange: [({ data, originalDoc, req }) => {
      // Only official/primary facts can be confirmed. Any route to 'confirmed' (Confirm action or admin edit) records who and when.
      const st = data?.sourceType ?? originalDoc?.sourceType, becoming = data?.status === 'confirmed' && originalDoc?.status !== 'confirmed'
      if ((data?.status ?? originalDoc?.status) === 'confirmed' && st !== 'official' && st !== 'primary')
        throw new APIError(`A ${st} source cannot be confirmed. Only official or primary sources can be shown publicly; find one and add it as a new fact.`, 400, undefined, true)
      if (becoming) { data.confirmedBy = data.confirmedBy || req.user?.id || null; data.confirmedAt = data.confirmedAt || new Date().toISOString(); data.confirmNote = data.confirmNote || 'Confirmed in admin' }
      if (data?.status && data.status !== 'confirmed' && originalDoc?.status === 'confirmed') { data.confirmedBy = null; data.confirmedAt = null }
      return data
    }],
    beforeValidate: [({ data }) => {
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
