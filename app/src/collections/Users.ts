import type { CollectionConfig } from 'payload'
import { adminField, isStaff } from '../lib/access'
export const Users: CollectionConfig = {
  slug: 'users',
  admin: { useAsTitle: 'email', group: 'People' },
  auth: true,
  access: {
    read: ({ req }) => (isStaff(req.user as any) ? true : req.user ? { id: { equals: req.user.id } } : false),
    create: () => true,
    update: ({ req }) => (isStaff(req.user as any) ? true : req.user ? { id: { equals: req.user.id } } : false),
    delete: ({ req }) => isStaff(req.user as any),
  },
  fields: [
    { name: 'displayName', type: 'text' },
    { name: 'roles', type: 'select', hasMany: true, defaultValue: ['member'], saveToJWT: true,
      options: ['admin', 'moderator', 'member'], access: { create: adminField, update: adminField } },
    { name: 'ageConfirmed', type: 'select', options: ['13+', '18+'], admin: { description: 'Minimum age is an open decision for Damon.' } },
    { name: 'deletionRequestedAt', type: 'date' },
  ],
}
