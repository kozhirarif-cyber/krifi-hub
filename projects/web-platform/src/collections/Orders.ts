import type { CollectionConfig } from 'payload'
import { byRoleOrOwnCity, hasRole } from '../access/roles'

export const ORDER_STATUSES = ['new', 'confirmed', 'out-for-delivery', 'delivered', 'cancelled'] as const

export const Orders: CollectionConfig = {
  slug: 'orders',
  admin: {
    useAsTitle: 'ref',
    defaultColumns: ['ref', 'status', 'customerName', 'city', 'total', 'createdAt'],
    description: 'Website orders. Payment is cash on delivery.',
  },
  defaultSort: '-createdAt',
  access: {
    // Orders are only created by the website's checkout on the server (overrideAccess).
    create: () => false,
    read: byRoleOrOwnCity('city', 'orderDesk'),
    update: byRoleOrOwnCity('city', 'orderDesk'),
    delete: ({ req }) => hasRole(req.user as never, 'owner'),
  },
  fields: [
    { name: 'ref', type: 'text', required: true, unique: true, index: true, admin: { readOnly: true } },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'new',
      options: ORDER_STATUSES.map((s) => ({ label: s.replace(/-/g, ' '), value: s })),
    },
    {
      type: 'row',
      fields: [
        { name: 'customerName', type: 'text', required: true },
        { name: 'phone', type: 'text', required: true },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'city',
          type: 'select',
          required: true,
          options: [
            { label: 'Erbil', value: 'erbil' },
            { label: 'Sulaymaniyah', value: 'sulaymaniyah' },
          ],
        },
        { name: 'area', type: 'text', required: true },
      ],
    },
    { name: 'address', type: 'textarea', required: true },
    { name: 'notes', type: 'textarea' },
    {
      name: 'items',
      type: 'array',
      required: true,
      admin: { readOnly: true },
      fields: [
        { name: 'product', type: 'relationship', relationTo: 'products' },
        { name: 'name', type: 'text', required: true },
        { name: 'pack', type: 'text' },
        { name: 'unitPrice', type: 'number', required: true },
        { name: 'quantity', type: 'number', required: true },
        { name: 'lineTotal', type: 'number', required: true },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'subtotal', type: 'number', required: true, admin: { readOnly: true } },
        { name: 'deliveryFee', type: 'number', required: true, admin: { readOnly: true } },
        { name: 'total', type: 'number', required: true, admin: { readOnly: true } },
      ],
    },
    { name: 'paymentMethod', type: 'text', defaultValue: 'cash-on-delivery', admin: { readOnly: true } },
    { name: 'locale', type: 'text', admin: { readOnly: true, position: 'sidebar' } },
    { name: 'staffNotes', type: 'textarea', admin: { position: 'sidebar' } },
  ],
}
