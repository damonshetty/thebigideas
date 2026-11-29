import type { CollectionConfig } from 'payload'
import { isStaff, ownOrStaff, signedIn, staffOnly, adminOnly, publishedContentOrStaff, staffField } from '../lib/access'
import { screenOnCreate, storeEmbeddingOnCreate } from '../lib/submissions/hooks'
const setUser = ({ req, data, operation }: any) => {
  if (operation === 'create' && req.user && !isStaff(req.user)) data.user = req.user.id
  return data
}
export const logStatus = (collection: string, field: string) => async ({ doc, previousDoc, req, operation }: any) => {
  if (operation === 'update' && previousDoc?.[field] !== doc[field]) {
    await req.payload.create({ collection: 'moderation-log', req, overrideAccess: true, data: {
      targetCollection: collection, targetId: String(doc.id), action: `${field}: ${previousDoc?.[field] ?? '-'} -> ${doc[field]}`,
      reason: doc.moderatorNotes || doc.resolution || doc.confirmNote || '', moderator: req.user?.id } as any })
  }
}
export const Votes: CollectionConfig = {
  slug: 'votes',
  admin: { group: 'People’s layer', defaultColumns: ['idea', 'user', 'createdAt'] },
  access: { read: ownOrStaff(), create: signedIn, update: () => false, delete: ownOrStaff() },
  indexes: [{ fields: ['user', 'idea'], unique: true }],
  fields: [
    { name: 'user', type: 'relationship', relationTo: 'users', required: true },
    { name: 'idea', type: 'relationship', relationTo: 'ideas', required: true },
  ],
  hooks: { beforeValidate: [setUser] },
}
export const Comments: CollectionConfig = {
  slug: 'comments',
  admin: { group: 'People’s layer', useAsTitle: 'body' },
  access: {
    read: publishedContentOrStaff,
    create: signedIn, update: staffOnly, delete: staffOnly,
  },
  fields: [
    { name: 'user', type: 'relationship', relationTo: 'users', admin: { description: 'Empty only when the member deleted their account (comment anonymised).' } },
    { name: 'idea', type: 'relationship', relationTo: 'ideas', required: true },
    { name: 'parent', type: 'relationship', relationTo: 'comments' },
    { name: 'authorName', type: 'text', admin: { description: 'Display name snapshot shown publicly.' } },
    { name: 'body', type: 'textarea', required: true, maxLength: 4000 },
    { name: 'moderationMode', type: 'select', options: ['pre', 'post'], admin: { readOnly: true, description: 'pre = held until approved; post = published at once, reviewable.' } },
    { name: 'status', type: 'select', defaultValue: 'pending', options: ['pending', 'published', 'hidden', 'rejected'],
      access: { create: ({ req }) => isStaff(req.user as any), update: ({ req }) => isStaff(req.user as any) } },
  ],
  hooks: { beforeValidate: [setUser], afterChange: [logStatus('comments', 'status')] },
}
export const Submissions: CollectionConfig = {
  slug: 'submissions',
  admin: { group: 'People’s layer', useAsTitle: 'title', defaultColumns: ['title', 'moderationStatus', 'createdAt'] },
  access: { read: ownOrStaff('submitter'), create: signedIn, update: staffOnly, delete: adminOnly },
  fields: [
    { name: 'submitter', type: 'relationship', relationTo: 'users', admin: { description: 'Empty only when the member deleted their account; published ideas stay under the Submission Licence.' } },
    { name: 'title', type: 'text', required: true, maxLength: 120 },
    { name: 'description', type: 'textarea', required: true, maxLength: 5000 },
    { name: 'category', type: 'relationship', relationTo: 'categories' },
    { name: 'link', type: 'text' },
    { name: 'declOriginator', type: 'checkbox', required: true, label: 'I am the originator or have the right to submit' },
    { name: 'declNoConfidential', type: 'checkbox', required: true, label: 'Contains no confidential or third-party material' },
    { name: 'declLicence', type: 'checkbox', required: true, label: 'I accept the Submission Licence' },
    { name: 'ipWarningAcknowledged', type: 'checkbox', required: true },
    { name: 'licenceVersion', type: 'text', required: true },
    { name: 'licenceAcceptedAt', type: 'date', required: true },
    { name: 'moderationStatus', type: 'select', defaultValue: 'pending', options: ['pending', 'changes_requested', 'published', 'rejected', 'withdrawn'],
      access: { create: ({ req }) => isStaff(req.user as any), update: ({ req }) => isStaff(req.user as any) } },
    { name: 'moderatorNotes', type: 'textarea', access: { read: ({ req }) => isStaff(req.user as any) } },
    { name: 'screenFlags', type: 'text', access: { read: staffField, update: staffField }, admin: { readOnly: true, description: 'Automatic notes for the moderator. They never publish or reject the idea.' } },
    { name: 'suggestedCategorySlug', type: 'text', access: { read: staffField, update: staffField }, admin: { readOnly: true, description: 'Nearest category from the local check. Not applied to the idea, and not a score.' } },
    { name: 'duplicateMatches', type: 'json', access: { read: staffField, update: staffField }, admin: { readOnly: true, description: 'Likely duplicates: a public slug, or another submission’s id. No extra copy of the words.' } },
    { name: 'screenVersion', type: 'text', access: { read: staffField, update: staffField }, admin: { readOnly: true, description: 'Which version of the local checks ran.' } },
    { name: 'embeddingStored', type: 'checkbox', defaultValue: false, access: { read: staffField, update: staffField }, admin: { readOnly: true, description: 'A vector of the title and description is stored until this submission is deleted.' } },
  ],
  hooks: {
    beforeValidate: [({ req, data, operation }: any) => {
      if (operation === 'create' && req.user && !isStaff(req.user)) data.submitter = req.user.id
      if (operation === 'create' && !(data.declOriginator && data.declNoConfidential && data.declLicence && data.ipWarningAcknowledged))
        throw new Error('All declarations and the IP warning must be accepted.')
      return data
    }],
    beforeChange: [screenOnCreate],
    afterChange: [storeEmbeddingOnCreate, logStatus('submissions', 'moderationStatus')],
  },
}
export const Reports: CollectionConfig = {
  slug: 'reports',
  admin: { group: 'Moderation' },
  access: { read: staffOnly, create: () => true, update: staffOnly, delete: adminOnly },
  fields: [
    { name: 'targetCollection', type: 'select', required: true, options: ['ideas', 'comments', 'submissions', 'arguments', 'facts'] },
    { name: 'targetId', type: 'text', required: true },
    { name: 'reason', type: 'select', required: true, options: ['illegal', 'ip', 'defamation', 'personal_data', 'spam', 'other'] },
    { name: 'details', type: 'textarea', maxLength: 2000 },
    { name: 'reporter', type: 'relationship', relationTo: 'users' },
    { name: 'status', type: 'select', defaultValue: 'open', options: ['open', 'actioned', 'dismissed'] },
    { name: 'resolution', type: 'textarea' },
  ],
  hooks: { afterChange: [logStatus('reports', 'status')] },
}
/** Crowd "suggest a source or correction" on a public fact. Staff-only queue. Never auto-published, never emails anyone,
 *  and never changes a fact: staff must open and confirm an official or primary source and edit the fact by hand.
 *  Minimum data: the fact, the account, an optional URL, the note, and whether the sender was under 18 (pre-moderation). */
export const FactCorrections: CollectionConfig = {
  slug: 'fact-corrections',
  admin: { group: 'Moderation', defaultColumns: ['fact', 'status', 'fromMinor', 'dealtAt', 'createdAt'], description: 'Leads only. Accepting one does NOT change the fact; confirm the official or primary source, then edit the fact yourself. Dealt-with suggestions are deleted after the retention period in siteConfig.' },
  access: { read: staffOnly, create: () => false, update: staffOnly, delete: adminOnly },
  fields: [
    { name: 'fact', type: 'relationship', relationTo: 'facts', required: true },
    { name: 'user', type: 'relationship', relationTo: 'users', required: true },
    { name: 'sourceUrl', type: 'text', maxLength: 500 },
    { name: 'note', type: 'textarea', required: true, maxLength: 2000 },
    { name: 'fromMinor', type: 'checkbox', defaultValue: false, admin: { description: 'Sender is under 18: pre-moderated; never credited publicly.' } },
    { name: 'status', type: 'select', defaultValue: 'pending', options: ['pending', 'used_as_lead', 'rejected'] },
    { name: 'dealtAt', type: 'date', admin: { description: 'Set automatically when status becomes kept-as-lead or rejected. Used for the 12-month retention purge.', readOnly: true, date: { pickerAppearance: 'dayAndTime' } } },
    { name: 'moderatorNotes', type: 'textarea' },
  ],
  hooks: {
    beforeChange: [({ data, originalDoc, operation }: any) => {
      if (!data) return data
      const next = data.status ?? originalDoc?.status
      const prev = originalDoc?.status
      const becomingDealt = operation === 'update' && (next === 'used_as_lead' || next === 'rejected') && next !== prev
      if (becomingDealt) data.dealtAt = new Date().toISOString() // always now: admin re-decision restarts the 12-month clock (same as /actions/moderate)
      if (next === 'pending') data.dealtAt = null
      return data
    }],
    afterChange: [logStatus('fact-corrections', 'status')],
  },
}
export const ModerationLog: CollectionConfig = {
  slug: 'moderation-log',
  admin: { group: 'Moderation', defaultColumns: ['targetCollection', 'targetId', 'action', 'createdAt'] },
  access: { read: staffOnly, create: staffOnly, update: () => false, delete: () => false },
  fields: [
    { name: 'targetCollection', type: 'text', required: true },
    { name: 'targetId', type: 'text', required: true },
    { name: 'action', type: 'text', required: true },
    { name: 'reason', type: 'textarea' },
    { name: 'moderator', type: 'relationship', relationTo: 'users' },
  ],
}
export const TakedownRequests: CollectionConfig = {
  slug: 'takedown-requests',
  admin: { group: 'Moderation' },
  access: { read: staffOnly, create: () => true, update: staffOnly, delete: adminOnly },
  fields: [
    { name: 'kind', type: 'select', required: true, options: ['featured_person', 'rights_holder', 'legal'] },
    { name: 'contactEmail', type: 'email', required: true },
    { name: 'url', type: 'text', required: true },
    { name: 'details', type: 'textarea', required: true },
    { name: 'status', type: 'select', defaultValue: 'open', options: ['open', 'actioned', 'rejected'] },
  ],
}
export const PageHits: CollectionConfig = {
  slug: 'page-hits',
  admin: { group: 'Stats', description: 'Cookieless daily counter. Bots (UA containing "bot") are never counted.' },
  access: { read: staffOnly, create: () => false, update: () => false, delete: adminOnly },
  indexes: [{ fields: ['day', 'path'], unique: true }],
  fields: [
    { name: 'day', type: 'text', required: true },
    { name: 'path', type: 'text', required: true },
    { name: 'count', type: 'number', defaultValue: 0 },
  ],
}
