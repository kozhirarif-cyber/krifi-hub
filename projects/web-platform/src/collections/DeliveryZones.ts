import { revalidateAfterChange, revalidateAfterDelete } from '../hooks/revalidateSite'
import type { CollectionConfig } from 'payload'
import { anyone, isOwner } from '../access/roles'

export const DeliveryZones: CollectionConfig = {
  slug: 'delivery-zones',
  admin: { useAsTitle: 'label', defaultColumns: ['label', 'city', 'fee', 'active'] },
  access: { read: anyone, create: isOwner, update: isOwner, delete: isOwner },
  hooks: { afterChange: [revalidateAfterChange], afterDelete: [revalidateAfterDelete] },
  fields: [
    { name: 'label', type: 'text', required: true, localized: true },
    {
      name: 'city',
      type: 'select',
      required: true,
      unique: true,
      options: [
        { label: 'Erbil', value: 'erbil' },
        { label: 'Sulaymaniyah', value: 'sulaymaniyah' },
      ],
    },
    {
      name: 'fee',
      type: 'number',
      required: true,
      min: 0,
      admin: { description: 'Delivery fee in IQD. The seeded 5,000 is the estimate from doc03 — confirm before launch.' },
    },
    { name: 'days', type: 'text', localized: true, admin: { description: 'e.g. Sunday to Thursday, next day' } },
    { name: 'active', type: 'checkbox', defaultValue: true },
  ],
}
