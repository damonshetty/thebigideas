import { isMinor } from './moderation'
import type { Access, FieldAccess } from 'payload'
import { portfolioMode } from './portfolio'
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

/** Portfolio mode: ids of published, non-EXAMPLE ideas with at least one confirmed official/primary/secondary fact. */
export async function portfolioIdeaIds(payload: any): Promise<(number | string)[]> {
  const { rows } = await payload.db.pool.query(`SELECT DISTINCT f.idea_id AS id FROM facts f JOIN ideas i ON i.id = f.idea_id
    WHERE f.status = 'confirmed' AND f.source_type IN ('official','primary','secondary') AND i.status = 'published' AND i.is_example IS NOT TRUE`)
  return rows.map((r: any) => r.id)
}
/** Ideas read access. Portfolio mode applies to everyone, staff included (sign-in is off there). */
export const ideasRead: Access = async ({ req }) => {
  if (portfolioMode()) {
    const ids = await portfolioIdeaIds(req.payload)
    return { and: [{ status: { equals: 'published' } }, { isExample: { not_equals: true } }, { id: { in: ids.length ? ids : [-1] } }] } as any
  }
  return isStaff(req.user as U) ? true : { status: { in: ['published'] } }
}
/** Member content (comments, For/Against opinions) is not shown in portfolio mode. */
export const publishedContentOrStaff: Access = ({ req }) =>
  portfolioMode() ? ({ id: { in: [-1] } } as any) : isStaff(req.user as U) ? true : { status: { equals: 'published' } }
