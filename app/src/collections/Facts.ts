import { evidenceIds, factChangeBreaks } from '../lib/scoreEvidence'
import { lockFacts } from '../lib/locks'
import { APIError, type CollectionConfig, type Where } from 'payload'
import { isStaff, staffOnly, adminOnly } from '../lib/access'
import { portfolioMode } from '../lib/portfolio'
import { CRITERIA } from './Ideas'
import { logStatus } from './People'
export const Facts: CollectionConfig = {
  slug: 'facts',
  admin: { useAsTitle: 'field', group: 'Evidence', defaultColumns: ['idea', 'field', 'supports', 'status', 'checkedOn'], listSearchableFields: ['field', 'value', 'sourceUrl'],
    description: 'Add one fact per row. Copy the wording or figure exactly as the source states it, and set the checked-on date.' },
  access: {
        // Public: confirmed official/primary/secondary facts on published ideas only (Damon, 1 Nov 2026: secondary facts may be shown with a clear 'Secondary source' label; leads stay staff-only). Facts on draft ideas (e.g. research imports) are staff-only.
    // Portfolio mode (everyone, staff included): the same public rule, and never facts on EXAMPLE ideas.
    read: ({ req }) => (portfolioMode() ? ({ and: [{ status: { equals: 'confirmed' } }, { sourceType: { in: ['official', 'primary', 'secondary'] } }, { 'idea.status': { equals: 'published' } }, { 'idea.isExample': { not_equals: true } }] } as Where)
      : isStaff(req.user as any) ? true : ({ and: [{ status: { equals: 'confirmed' } }, { sourceType: { in: ['official', 'primary', 'secondary'] } }, { 'idea.status': { equals: 'published' } }] } as Where)),
    create: staffOnly, update: staffOnly, delete: adminOnly,
  },
  fields: [
    { name: 'idea', type: 'relationship', relationTo: 'ideas', required: true, index: true },
    { name: 'field', type: 'text', required: true, admin: { description: 'What this fact states, e.g. "users_worldwide".' } },
    { name: 'kind', type: 'select', required: true, defaultValue: 'impact', options: [
      { label: 'Impact fact (can feed the score)', value: 'impact' }, { label: 'Downside (shown, never scored)', value: 'downside' } ] },
    { name: 'supports', type: 'select', options: [...CRITERIA], admin: { description: 'Which scoring criterion this fact supports. Not allowed for downsides.', condition: (d) => d?.kind !== 'downside' } },
    { type: 'row', fields: [{ name: 'value', type: 'text' }, { name: 'unit', type: 'text' }] },
    { name: 'sourceUrl', type: 'text', required: true, admin: { description: 'Official, primary or reliable secondary page (not Wikipedia). Must start with https://' },
      validate: (v: any) => (/^https?:\/\//i.test(String(v || '')) ? true : 'Enter a full http(s) URL') },
    { name: 'sourceType', type: 'select', required: true, options: ['official', 'primary', 'secondary', 'lead'],
      admin: { description: 'official = the responsible body; primary = the original document; secondary = a reliable summary of either (e.g. IEEE History Center wiki at ethw.org); shown publicly with a Secondary source label; lead = pointer only (never confirmed or shown).' } },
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
    // Don't let a fact that a score cites be deleted, or changed so the score loses its official/primary evidence.
    beforeDelete: [async ({ id, req }) => {
      await lockFacts(req, [id], 'update')
      const sc = (await req.payload.find({ collection: 'scores', where: { 'subScores.evidence': { in: [id] } }, depth: 0, pagination: false, overrideAccess: true, req })).docs
      if (sc.length) throw new APIError(`Fact ${id} is cited as evidence by score ${sc.map((s: any) => s.id).join(', ')}. Remove it from those sub-scores first (or clear the sub-score), then delete the fact.`, 400, undefined, true)
    }],
    beforeChange: [async ({ data, originalDoc, req, operation }) => {
      // Official, primary and secondary facts can be confirmed; leads never. Any route to 'confirmed' (Confirm action or admin edit) records who and when.
      const st = data?.sourceType ?? originalDoc?.sourceType, becoming = data?.status === 'confirmed' && originalDoc?.status !== 'confirmed'
      if ((data?.status ?? originalDoc?.status) === 'confirmed' && !['official', 'primary', 'secondary'].includes(st))
        throw new APIError(`A ${st} cannot be confirmed. Leads are pointers only; find an official, primary or secondary source and add it as a new fact.`, 400, undefined, true)
      if (becoming) { data.confirmedBy = data.confirmedBy || req.user?.id || null; data.confirmedAt = data.confirmedAt || new Date().toISOString(); data.confirmNote = data.confirmNote || 'Confirmed in admin' }
      if (data?.status && data.status !== 'confirmed' && originalDoc?.status === 'confirmed') { data.confirmedBy = null; data.confirmedAt = null }
      if (operation === 'update' && originalDoc?.id != null) {
        await lockFacts(req, [originalDoc.id], 'update')
        const sc = (await req.payload.find({ collection: 'scores', where: { 'subScores.evidence': { in: [originalDoc.id] } }, depth: 0, pagination: false, overrideAccess: true, req })).docs as any[]
        if (sc.length) {
          const ids = [...new Set(sc.flatMap((s) => (s.subScores ?? []).flatMap((x: any) => evidenceIds(x))))]
          const norm = (f: any) => ({ ...f, idea: typeof f.idea === 'object' && f.idea ? f.idea.id : f.idea })
          const facts = (await req.payload.find({ collection: 'facts', where: { id: { in: ids } }, depth: 0, pagination: false, overrideAccess: true, req })).docs.map(norm)
          const broken = factChangeBreaks(originalDoc.id, norm({ ...originalDoc, ...data, id: originalDoc.id }), sc, facts)
          if (broken.length) throw new APIError(`This change would leave score ${broken.map((s) => s.id).join(', ')} without a confirmed official or primary fact for a sub-score (secondary facts do not count). Update or clear those sub-scores first.`, 400, undefined, true)
        }
      }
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
