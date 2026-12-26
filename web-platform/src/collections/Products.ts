import { revalidateAfterChange, revalidateAfterDelete } from '../hooks/revalidateSite'
import type { CollectionConfig } from 'payload'
import { anyone, fieldOwnerOnly, fieldOwnerOrRep, hasRole } from '../access/roles'

const rating = (name: string) => ({
  name,
  type: 'number' as const,
  min: 0,
  max: 5,
  admin: { step: 0.5, width: '25%' },
})

export const Products: CollectionConfig = {
  slug: 'products',
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'brand', 'category', 'pack', 'retailPrice', 'inStock'],
    description: 'Retail prices are public on the website. Trade prices are only visible to the owner and sales reps.',
  },
  defaultSort: 'sortOrder',
  hooks: { afterChange: [revalidateAfterChange], afterDelete: [revalidateAfterDelete] },
  access: {
    read: anyone,
    create: ({ req }) => hasRole(req.user as never, 'owner'),
    delete: ({ req }) => hasRole(req.user as never, 'owner'),
    update: ({ req }) => hasRole(req.user as never, 'owner', 'orderDesk', 'editor'),
  },
  fields: [
    { name: 'name', type: 'text', required: true, localized: true },
    { name: 'slug', type: 'text', required: true, unique: true, index: true, admin: { position: 'sidebar' } },
    {
      type: 'row',
      fields: [
        {
          name: 'brand',
          type: 'select',
          required: true,
          defaultValue: 'krifi',
          options: [
            { label: 'Krifi Caffè', value: 'krifi' },
            { label: 'Foggy Mug', value: 'foggy-mug' },
          ],
        },
        {
          name: 'category',
          type: 'select',
          required: true,
          options: [
            { label: 'Bar blends (HoReCa)', value: 'bar' },
            { label: 'Capsules', value: 'capsules' },
            { label: 'Drinks', value: 'drinks' },
          ],
        },
        { name: 'code', type: 'text', admin: { description: 'Krifi product code, e.g. 0102' } },
      ],
    },
    {
      name: 'uses',
      type: 'select',
      hasMany: true,
      options: [
        { label: 'Café machine', value: 'cafe' },
        { label: 'Home', value: 'home' },
        { label: 'Office', value: 'office' },
        { label: 'Vending', value: 'vending' },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'pack', type: 'text', required: true, localized: true, admin: { description: 'e.g. 1 kg bag' } },
        { name: 'netWeightGrams', type: 'number', required: true, min: 1 },
        {
          name: 'retailPrice',
          type: 'number',
          required: true,
          min: 0,
          admin: { description: 'Public price in IQD (Retail B2C column).' },
          access: { update: fieldOwnerOnly },
        },
      ],
    },
    { name: 'tagline', type: 'text', localized: true, admin: { description: 'One line, shown on cards.' } },
    { name: 'description', type: 'textarea', localized: true },
    { name: 'bestFor', type: 'text', localized: true },
    { name: 'composition', type: 'text', localized: true, admin: { description: 'e.g. 60% Arabica, 40% Robusta' } },
    { name: 'story', type: 'textarea', localized: true },
    {
      name: 'sensory',
      type: 'group',
      admin: { description: 'Catalogue cup ratings, 0 to 5 in half steps. Leave empty if unknown.' },
      fields: [{ type: 'row', fields: [rating('aroma'), rating('body'), rating('acidity'), rating('sweetness')] }],
    },
    {
      name: 'accent',
      type: 'text',
      admin: { description: 'Blend color as HEX, e.g. #FDE531. Used for the product page.' },
    },
    { name: 'photo', type: 'upload', relationTo: 'media', admin: { description: 'Optional. Overrides the built-in image.' } },
    { name: 'imagePath', type: 'text', admin: { description: 'Built-in cut-out image in /public, used when no photo is uploaded.' } },
    {
      type: 'row',
      fields: [
        { name: 'inStock', type: 'checkbox', defaultValue: true },
        { name: 'featured', type: 'checkbox', defaultValue: false },
        { name: 'sortOrder', type: 'number', defaultValue: 100 },
      ],
    },
    {
      name: 'tradePrices',
      type: 'group',
      admin: { description: 'Private. Never shown on the public website.' },
      access: { read: fieldOwnerOrRep, update: fieldOwnerOnly, create: fieldOwnerOnly },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'horecaC', label: 'HoReCa C (list)', type: 'number' },
            { name: 'horecaB', label: 'HoReCa B', type: 'number' },
            { name: 'horecaA', label: 'HoReCa A', type: 'number' },
            { name: 'wholesale', label: 'Wholesale', type: 'number' },
          ],
        },
      ],
    },
  ],
}
