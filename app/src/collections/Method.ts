import type { CollectionConfig } from 'payload'
import { adminOnly, isStaff, staffOnly } from '../lib/access'
import { CRITERIA } from './Ideas'
export const MethodVersions: CollectionConfig = {
  slug: 'method-versions',
  admin: { useAsTitle: 'version', group: 'Method', defaultColumns: ['version', 'scope', 'status', 'approvedAt'] },
  access: { read: () => true, create: adminOnly, update: adminOnly, delete: adminOnly },
  fields: [
    { name: 'version', type: 'text', required: true },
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
    { name: 'isExample', type: 'checkbox', defaultValue: false },
    { name: 'subScores', type: 'array', fields: [
      { name: 'key', type: 'text', required: true },
      { name: 'value', type: 'number', min: 0, max: 100, admin: { description: 'Blank = no sourced data (shown as \"No sourced data\", never guessed). Base values on confirmed official or primary facts only; secondary facts do not count (Damon, 1 Nov 2026).' } } ] },
    { name: 'total', type: 'number' },
    { name: 'uncertaintyLow', type: 'number' },
    { name: 'uncertaintyHigh', type: 'number' },
    { name: 'inputsHash', type: 'text' },
    { name: 'computedAt', type: 'date' },
  ],
}
