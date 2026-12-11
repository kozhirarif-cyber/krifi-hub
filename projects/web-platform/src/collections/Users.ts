import type { CollectionConfig } from 'payload'
import { CITIES, ROLES, hasRole, isOwner } from '../access/roles'

export const Users: CollectionConfig = {
  slug: 'users',
  admin: { useAsTitle: 'email', defaultColumns: ['email', 'name', 'role', 'city'] },
  auth: {
    maxLoginAttempts: 5,
    lockTime: 15 * 60 * 1000,
    cookies: { sameSite: 'Lax', secure: process.env.NODE_ENV === 'production' },
  },
  access: {
    // Staff can read their own record; the owner manages everyone.
    read: ({ req }) => (hasRole(req.user as never, 'owner') ? true : { id: { equals: req.user?.id } }),
    create: isOwner,
    delete: isOwner,
    update: ({ req }) => (hasRole(req.user as never, 'owner') ? true : { id: { equals: req.user?.id } }),
  },
  fields: [
    { name: 'name', type: 'text' },
    {
      name: 'role',
      type: 'select',
      required: true,
      defaultValue: 'editor',
      options: [
        { label: 'Owner', value: 'owner' },
        { label: 'Sales rep', value: 'rep' },
        { label: 'Order desk', value: 'orderDesk' },
        { label: 'Content editor', value: 'editor' },
      ] satisfies { value: (typeof ROLES)[number]; label: string }[],
      access: { update: ({ req }) => hasRole(req.user as never, 'owner') },
      saveToJWT: true,
    },
    {
      name: 'city',
      type: 'select',
      options: CITIES.map((c) => ({ label: c === 'erbil' ? 'Erbil' : 'Sulaymaniyah', value: c })),
      admin: { description: 'Sales reps only see orders and leads for this city.' },
      access: { update: ({ req }) => hasRole(req.user as never, 'owner') },
      saveToJWT: true,
    },
  ],
}
