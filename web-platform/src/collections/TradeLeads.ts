import type { CollectionConfig } from 'payload'
import { hasRole, leadsAccess } from '../access/roles'

export const LEAD_STAGES = ['new', 'contacted', 'tasting-booked', 'proposal', 'won', 'lost'] as const
export const BUSINESS_TYPES = ['cafe', 'restaurant', 'hotel', 'office', 'wholesaler', 'other'] as const

export const TradeLeads: CollectionConfig = {
  slug: 'trade-leads',
  labels: { singular: 'Trade lead', plural: 'Trade leads' },
  admin: {
    useAsTitle: 'businessName',
    defaultColumns: ['businessName', 'businessType', 'city', 'assignedTo', 'stage', 'createdAt'],
    description: 'Business enquiries and tasting requests from the website. Reps only see leads routed to them; wholesale and other cities go to the owner.',
  },
  defaultSort: '-createdAt',
  access: {
    create: () => false,
    read: leadsAccess,
    update: leadsAccess,
    delete: ({ req }) => hasRole(req.user as never, 'owner'),
  },
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'businessName', type: 'text', required: true },
        {
          name: 'businessType',
          type: 'select',
          required: true,
          options: BUSINESS_TYPES.map((t) => ({ label: t, value: t })),
        },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'city', type: 'text', required: true, index: true, admin: { description: 'erbil, sulaymaniyah or another city' } },
        { name: 'area', type: 'text' },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'contactName', type: 'text', required: true },
        { name: 'phone', type: 'text', required: true },
        { name: 'email', type: 'email' },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'currentCoffee', type: 'text' },
        { name: 'kgPerMonth', type: 'number' },
        {
          name: 'machine',
          type: 'select',
          options: [
            { label: 'Own machine', value: 'own' },
            { label: "Supplier's machine", value: 'supplier' },
            { label: 'No machine yet', value: 'none' },
          ],
        },
      ],
    },
    { name: 'wantsTasting', type: 'checkbox', defaultValue: true },
    { name: 'preferredTime', type: 'text' },
    { name: 'message', type: 'textarea' },
    {
      name: 'assignedTo',
      type: 'select',
      required: true,
      options: [
        { label: 'Erbil rep', value: 'erbil-rep' },
        { label: 'Sulaymaniyah rep', value: 'sulaymaniyah-rep' },
        { label: 'Owner', value: 'owner' },
      ],
      admin: { position: 'sidebar' },
    },
    {
      name: 'stage',
      type: 'select',
      required: true,
      defaultValue: 'new',
      options: LEAD_STAGES.map((s) => ({ label: s.replace(/-/g, ' '), value: s })),
      admin: { position: 'sidebar' },
    },
    { name: 'source', type: 'text', admin: { position: 'sidebar', readOnly: true } },
    { name: 'locale', type: 'text', admin: { position: 'sidebar', readOnly: true } },
    { name: 'repNotes', type: 'textarea' },
  ],
}
