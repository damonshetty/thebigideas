import { isMinor } from './moderation'
import type { Access, FieldAccess } from 'payload'
type U = { roles?: string[] } | null | undefined
export const isStaff = (u: U) => !!u?.roles?.some((r) => r === 'admin' || r === 'moderator')
export const isAdmin = (u: U) => !!u?.roles?.includes('admin')
export const staffOnly: Access = ({ req }) => isStaff(req.user as U)
export const adminOnly: Access = ({ req }) => isAdmin(req.user as U)
export const adminField: FieldAccess = ({ req }) => isAdmin(req.user as U)
/** public sees published only; staff see everything */
export const publishedOrStaff =
  (field = 'status', values: string[] = ['published']): Access =>
  ({ req }) =>
    isStaff(req.user as U) ? true : { [field]: { in: values } }
/** signed-in users can read/write own docs; staff all */
export const ownOrStaff =
  (field = 'user'): Access =>
  ({ req }) =>
    isStaff(req.user as U) ? true : req.user ? { [field]: { equals: req.user.id } } : false
export const signedIn: Access = ({ req }) => !!req.user

export const staffField: FieldAccess = ({ req }) => isStaff(req.user as U)
export const nobody: FieldAccess = () => false
/** Safety fields: set once by the server at sign-up (overrideAccess), changeable only by staff. */
export const lockedForMembers = { create: staffField, update: staffField }
/** Public author label. Members aged 13-17 are always shown as "Member" (Children's Code: no public profile by default). */
export const publicName = (u: any) => (isMinor(u) ? 'Member' : u?.displayName || 'Member')
