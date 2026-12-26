import type { Access, FieldAccess, Where } from 'payload'

export const ROLES = ['owner', 'rep', 'orderDesk', 'editor'] as const
export type Role = (typeof ROLES)[number]
export const CITIES = ['erbil', 'sulaymaniyah'] as const
export type City = (typeof CITIES)[number]

type MaybeUser = { role?: Role | null; city?: City | null } | null | undefined

export const hasRole = (user: MaybeUser, ...roles: Role[]): boolean =>
  !!user?.role && roles.includes(user.role)

export const isOwner: Access = ({ req }) => hasRole(req.user as MaybeUser, 'owner')
export const isStaff: Access = ({ req }) => !!req.user
export const anyone: Access = () => true

/** Owner and the given roles get everything; a rep only sees records for their own city. */
export const byRoleOrOwnCity =
  (cityField: string, ...roles: Role[]): Access =>
  ({ req }) => {
    const user = req.user as MaybeUser
    if (hasRole(user, 'owner', ...roles)) return true
    if (hasRole(user, 'rep') && user?.city) {
      const where: Where = { [cityField]: { equals: user.city } }
      return where
    }
    return false
  }

/** Leads: owner sees all; a rep sees only leads routed to their city's rep. */
export const leadsAccess: Access = ({ req }) => {
  const user = req.user as MaybeUser
  if (hasRole(user, 'owner')) return true
  if (hasRole(user, 'rep') && user?.city) {
    const where: Where = { assignedTo: { equals: `${user.city}-rep` } }
    return where
  }
  return false
}

export const fieldOwnerOrRep: FieldAccess = ({ req }) =>
  hasRole(req.user as MaybeUser, 'owner', 'rep')
export const fieldOwnerOnly: FieldAccess = ({ req }) => hasRole(req.user as MaybeUser, 'owner')
