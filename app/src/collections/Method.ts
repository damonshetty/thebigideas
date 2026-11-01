import { APIError, type CollectionConfig } from 'payload'
import { evidenceIds, scoreEvidenceProblems } from '../lib/scoreEvidence'
import { lockFacts, lockIdeas } from '../lib/locks'
import { isPublicMethod, nextVersion, weightsChanged } from '../lib/methodVersion'
import { adminOnly, isStaff, staffOnly } from '../lib/access'
import { CRITERIA } from './Ideas'
export const MethodVersions: CollectionConfig = {
  slug: 'method-versions',
  admin: { useAsTitle: 'version', group: 'Method', defaultColumns: ['version', 'scope', 'status', 'approvedAt'] },
  // The public may read only published (trial, approved, retired) versions; drafts are staff-only, including via the API.
  access: { read: ({ req }) => (isStaff(req.user as any) ? true : { status: { in: ['trial', 'approved', 'retired'] } }), create: adminOnly, update: adminOnly, delete: adminOnly },
  fields: [
    { name: 'version', type: 'text', required: true, unique: true, admin: { description: 'Trial, approved and retired versions are frozen: changing their criteria or weights saves the change as a NEW draft version (this one stays as it was).' } },
    { name: 'previousVersion', type: 'text', admin: { readOnly: true, description: 'Set automatically when a version is created from another.' } },
    { name: 'scope', type: 'select', defaultValue: 'global', options: ['global', 'category'] },
    { name: 'category', type: 'relationship', relationTo: 'categories', admin: { condition: (d) => d?.scope === 'category' } },
    { name: 'status', type: 'select', required: true, defaultValue: 'draft', options: [
      { label: 'Draft', value: 'draft' }, { label: 'Trial, to review', value: 'trial' }, { label: 'Approved', value: 'approved' }, { label: 'Retired', value: 'retired' } ] },
    { name: 'criteria', type: 'array', required: true, fields: [
      { name: 'key', type: 'select', options: [...CRITERIA], required: true },
      { name: 'label', type: 'text', required: true },
      { name: 'measures', type: 'text' },
      { name: 'evidence', type: 'text' },
      { name: 'weight', type: 'number', required: true, min: 0, max: 100 } ] },
    { name: 'harmsHandling', type: 'select', defaultValue: 'undecided', options: [
      { label: 'Undecided', value: 'undecided' },
      { label: 'Sourced Downsides note, not scored (Damon’s decision)', value: 'note' },
      { label: 'Net-impact deduction (not used)', value: 'deduction' } ] },
    { name: 'approvedBy', type: 'text' },
    { name: 'approvedAt', type: 'date' },
    { name: 'changelog', type: 'textarea' },
  ],
  hooks: {
    // Changing the weights of a version that is in use creates a new draft version; the original stays frozen.
    beforeChange: [async ({ data, originalDoc, operation, req }) => {
      if (operation === 'update' && originalDoc && isPublicMethod(originalDoc.status) && data?.status === 'draft')
        throw new APIError(`Method v${originalDoc.version} is already published (${originalDoc.status}); it cannot go back to draft. Create a new version instead.`, 400, undefined, true)
      if (operation !== 'update' || !originalDoc || !isPublicMethod(originalDoc.status) || !weightsChanged(originalDoc.criteria, data?.criteria)) return data
      const taken = (await req.payload.find({ collection: 'method-versions', depth: 0, pagination: false, overrideAccess: true, req })).docs.map((d: any) => d.version)
      const v = nextVersion(originalDoc.version, taken)
      await req.payload.create({ collection: 'method-versions', overrideAccess: true, req, data: {
        version: v, previousVersion: originalDoc.version, scope: data.scope ?? originalDoc.scope, category: data.category ?? originalDoc.category, status: 'draft',
        criteria: data.criteria.map(({ id, ...c }: any) => c), harmsHandling: data.harmsHandling ?? originalDoc.harmsHandling,
        changelog: `Draft created from v${originalDoc.version} because its criteria or weights were changed on ${new Date().toISOString().slice(0, 10)}. Not in use until approved.` } as any })
      req.context = { ...(req.context || {}), newMethodVersion: v }
      return { ...data, criteria: originalDoc.criteria } // keep the in-use version unchanged
    }],
    beforeValidate: [({ data }) => {
      const sum = (data?.criteria ?? []).reduce((s: number, c: any) => s + (Number(c.weight) || 0), 0)
      if (data?.criteria?.length && sum !== 100) throw new Error(`Weights must total 100 (currently ${sum}).`)
      return data
    }],
  },
}
export const Scores: CollectionConfig = {
  slug: 'scores',
  admin: { group: 'Method', defaultColumns: ['idea', 'methodVersion', 'total', 'computedAt'] },
  access: { read: () => true, create: staffOnly, update: staffOnly, delete: adminOnly },
  fields: [
    { name: 'idea', type: 'relationship', relationTo: 'ideas', required: true, index: true },
    { name: 'methodVersion', type: 'relationship', relationTo: 'method-versions', required: true },
    { name: 'isExample', type: 'checkbox', defaultValue: false, admin: { readOnly: true, description: 'Set automatically from the idea: a score is an EXAMPLE only if its idea is an EXAMPLE idea. Cannot be ticked by hand.' } },
    { name: 'subScores', type: 'array', fields: [
      { name: 'key', type: 'text', required: true },
      { name: 'value', type: 'number', min: 0, max: 100, admin: { description: 'Blank = no sourced data (shown as \"No sourced data\", never guessed). Base values on confirmed official or primary facts only; secondary facts do not count (Damon, 1 Nov 2026).' } },
      { name: 'evidence', type: 'relationship', relationTo: 'facts', hasMany: true, admin: { description: 'Required when a value is entered: at least one confirmed official or primary fact on this idea that supports this criterion. Secondary facts do not count.' } } ] },
    { name: 'total', type: 'number' },
    { name: 'uncertaintyLow', type: 'number' },
    { name: 'uncertaintyHigh', type: 'number' },
    { name: 'inputsHash', type: 'text' },
    { name: 'computedAt', type: 'date' },
  ],
  hooks: {
    // Enforced, not just policy: block saving a sub-score with no confirmed official/primary evidence. EXAMPLE scores (layout only) are exempt.
    beforeChange: [async ({ data, originalDoc, req }) => {
      // The exemption follows the IDEA, never the score's own checkbox (which is derived here and read-only in admin).
      const idea = data?.idea ?? originalDoc?.idea; const ideaId = typeof idea === 'object' && idea ? idea.id : idea
      if (ideaId != null) await lockIdeas(req, [ideaId], 'share') // idea first, then facts (consistent lock order)
      const ideaDoc: any = ideaId != null ? await req.payload.findByID({ collection: 'ideas', id: ideaId, depth: 0, overrideAccess: true, req, disableErrors: true }) : null
      if (!ideaDoc) throw new APIError('A score must belong to an existing idea.', 400, undefined, true)
      data.isExample = !!ideaDoc.isExample
      if (data.isExample) return data
      const subs = (data?.subScores ?? originalDoc?.subScores ?? []) as any[]
      const ids = [...new Set(subs.flatMap((x) => evidenceIds(x)))]
      await lockFacts(req, ids, 'share')
      const facts = ids.length ? (await req.payload.find({ collection: 'facts', where: { id: { in: ids } }, depth: 0, pagination: false, overrideAccess: true, req })).docs : []
      const problems = scoreEvidenceProblems(ideaId, subs, facts.map((f: any) => ({ ...f, idea: typeof f.idea === 'object' ? f.idea?.id : f.idea })))
      if (problems.length) throw new APIError(problems.join(' '), 400, undefined, true)
      return data
    }],
  },
}
