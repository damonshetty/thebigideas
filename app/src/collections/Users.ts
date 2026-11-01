import type { CollectionConfig } from 'payload'
import { adminField, isStaff, lockedForMembers, nobody } from '../lib/access'
const SITE = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3210'
export const Users: CollectionConfig = {
  slug: 'users',
  admin: { useAsTitle: 'email', group: 'People' },
  auth: {
    verify: {
      generateEmailSubject: () => 'Confirm your email for The Big Ideas',
      generateEmailHTML: ({ token }: any) => `<p>Confirm your email to finish signing up:</p><p><a href="${SITE}/verify?token=${token}">${SITE}/verify?token=${token}</a></p>`,
    },
    forgotPassword: {
      generateEmailSubject: () => 'Reset your password for The Big Ideas',
      generateEmailHTML: (args: any) => `<p>Use this link to choose a new password (valid for 1 hour):</p><p><a href="${SITE}/reset-password?token=${args?.token}">${SITE}/reset-password?token=${args?.token}</a></p><p>If you did not ask for this, ignore this email.</p>`,
    },
    maxLoginAttempts: 5,
    lockTime: 15 * 60 * 1000,
    tokenExpiration: 60 * 60 * 24 * 14,
    cookies: { sameSite: 'Lax', secure: process.env.NODE_ENV === 'production' && !SITE.startsWith('http://localhost') },
  },
  hooks: {
    beforeChange: [({ req, operation, data, originalDoc }) => {
      // Members cannot change their email through the API (it would skip re-verification). Staff can, on request.
      if (operation === 'update' && req.user && !isStaff(req.user as any) && data?.email && originalDoc?.email && String(data.email).toLowerCase() !== String(originalDoc.email).toLowerCase())
        throw new Error('To change your email address, please contact us.')
      return data
    }],
  },
  access: {
    read: ({ req }) => (isStaff(req.user as any) ? true : req.user ? { id: { equals: req.user.id } } : false),
    create: ({ req }) => isStaff(req.user as any), // public sign-up goes through /actions/signup (age tick, limits)
    update: ({ req }) => (isStaff(req.user as any) ? true : req.user ? { id: { equals: req.user.id } } : false),
    delete: ({ req }) => isStaff(req.user as any),
  },
  fields: [
    { name: 'displayName', type: 'text', maxLength: 40 },
    { name: 'roles', type: 'select', hasMany: true, defaultValue: ['member'], saveToJWT: true,
      options: ['admin', 'moderator', 'member'], access: { create: adminField, update: adminField } },
    { name: 'ageBand', type: 'select', options: ['13-17', '18+'], saveToJWT: true, access: lockedForMembers,
      admin: { description: 'Data minimisation: we store only the age band, not date of birth. Under-18s get high-privacy defaults and all comments pre-moderated.' } },
    { name: 'privacy', type: 'group', admin: { description: 'High-privacy defaults. The site has no public profiles, DMs, location or ad profiling for anyone; these flags record that and stay locked off for under-18s.' }, fields: [
      { name: 'publicProfile', type: 'checkbox', defaultValue: false, access: { create: nobody, update: nobody }, admin: { readOnly: true } },
      { name: 'directMessages', type: 'checkbox', defaultValue: false, access: { create: nobody, update: nobody }, admin: { readOnly: true } },
      { name: 'shareLocation', type: 'checkbox', defaultValue: false, access: { create: nobody, update: nobody }, admin: { readOnly: true } },
      { name: 'personalisedAds', type: 'checkbox', defaultValue: false, access: { create: nobody, update: nobody }, admin: { readOnly: true } } ] },
    { name: 'ageConfirmedMin', type: 'number', access: lockedForMembers, admin: { description: 'Minimum age the member confirmed at sign-up (site minimum: 13).' } },
    { name: 'ageConfirmedAt', type: 'date', access: lockedForMembers },
    { name: 'termsVersion', type: 'text', access: lockedForMembers },
    { name: 'status', type: 'select', defaultValue: 'active', options: ['active', 'suspended'], access: { update: adminField, create: adminField } },
    { name: 'deletionRequestedAt', type: 'date', access: lockedForMembers },
  ],
}
