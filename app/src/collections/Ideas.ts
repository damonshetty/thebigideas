import { APIError, type CollectionConfig } from 'payload'
import { lockIdeas } from '../lib/locks'
import { adminField, adminOnly, publishedOrStaff, staffOnly } from '../lib/access'
export const CRITERIA = ['reach', 'depth', 'longevity', 'enabling', 'recognition', 'originality'] as const
export const Ideas: CollectionConfig = {
  slug: 'ideas',
  admin: { useAsTitle: 'title', group: 'Catalogue', defaultColumns: ['title', 'type', 'status', 'isExample'],
    preview: (doc: any) => (doc?.slug ? `/idea/${doc.slug}?preview=1` : null) },
  access: { read: publishedOrStaff(), create: staffOnly, update: staffOnly, delete: adminOnly },
  hooks: {
    // An idea can only be published when every fact it would display is confirmed by staff.
    beforeChange: [async ({ data, originalDoc, req }) => {
      if (data?.status === 'published' && originalDoc?.status !== 'published' && originalDoc?.id) {
        const n = (await req.payload.count({ collection: 'facts', req, overrideAccess: true, where: { and: [{ idea: { equals: originalDoc.id } }, { status: { equals: 'unconfirmed' } }, { sourceType: { in: ['official', 'primary', 'secondary'] } }] } })).totalDocs
        if (n) throw new APIError(`Cannot publish: ${n} fact${n === 1 ? ' is' : 's are'} still unconfirmed. Confirm or remove them first (leads are never shown, so they do not block) (Data quality page or draft preview).`, 400, undefined, true)
      }
      // An idea can't stop being an EXAMPLE while it has EXAMPLE scores (they were saved without the evidence check).
      if (originalDoc?.id && originalDoc.isExample && data?.isExample === false) {
        await lockIdeas(req, [originalDoc.id], 'update') // waits for any in-flight score save on this idea (it holds FOR SHARE)
        const n = (await req.payload.count({ collection: 'scores', req, overrideAccess: true, where: { and: [{ idea: { equals: originalDoc.id } }, { isExample: { equals: true } }] } })).totalDocs
        if (n) throw new APIError(`Cannot untick EXAMPLE: this idea has ${n} EXAMPLE score${n === 1 ? '' : 's'}, saved without the evidence check. Delete ${n === 1 ? 'it' : 'them'} first.`, 400, undefined, true)
      }
      return data
    }],
    // Keep each score's EXAMPLE flag in step with its idea.
    afterChange: [async ({ doc, previousDoc, req }) => {
      if (previousDoc && !!previousDoc.isExample !== !!doc.isExample)
        await req.payload.update({ collection: 'scores', where: { idea: { equals: doc.id } }, data: { isExample: !!doc.isExample }, overrideAccess: true, req })
      return doc
    }],
  },
  fields: [
    { name: 'title', type: 'text', required: true },
    { name: 'slug', type: 'text', required: true, unique: true, index: true },
    { name: 'isExample', type: 'checkbox', defaultValue: false, access: { create: adminField, update: adminField }, admin: { description: 'EXAMPLE layout entry: not real data. Shown with a warning banner. Admins only; scores on an EXAMPLE idea skip the evidence check, so it cannot be unticked while EXAMPLE scores exist.' } },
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
