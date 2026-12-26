import { CURRENCY_OPTIONS } from '../../core/currencies';
import type { CollectionDef } from '../../core/types';
import type { Links } from '../../ui/LinkedCollection';
import type { TabDef } from '../../ui/Tabs';

/** The Client data department's data. It lives in the clients data repository. */

/** Sample list of client types. The sales lead confirms the final list. */
const CLIENT_TYPES = ['Café', 'Restaurant', 'Hotel', 'Shop', 'Supermarket', 'Wholesaler', 'Office'];

export const CLIENTS_DEF: CollectionDef = {
  name: 'clients',
  label: 'Clients',
  idPrefix: 'C',
  fields: [
    { key: 'name', label: 'Client name', type: 'text', required: true, maxLength: 120 },
    {
      key: 'type',
      label: 'Type',
      type: 'choice',
      options: [...CLIENT_TYPES, 'Other'].map((type) => ({ value: type, label: type })),
    },
    {
      key: 'status',
      label: 'Status',
      type: 'choice',
      required: true,
      options: [
        { value: 'active', label: 'Active' },
        { value: 'on-hold', label: 'On hold' },
        { value: 'closed', label: 'Closed' },
      ],
    },
    { key: 'contact', label: 'Main contact', type: 'text', maxLength: 80 },
    { key: 'phone', label: 'Phone', type: 'text', maxLength: 40 },
    {
      key: 'email',
      label: 'Email',
      type: 'text',
      maxLength: 120,
      format: 'email',
      hideInTable: true,
    },
    { key: 'city', label: 'City', type: 'text', maxLength: 60 },
    { key: 'address', label: 'Address', type: 'longtext', maxLength: 300 },
    { key: 'priceList', label: 'Price list', type: 'choice', options: [] },
    { key: 'terms', label: 'Payment terms', type: 'text', maxLength: 120, hideInTable: true },
    { key: 'creditLimit', label: 'Credit limit', type: 'number', min: 0, hideInTable: true },
    { key: 'taxNumber', label: 'Tax number', type: 'text', maxLength: 40, hideInTable: true },
    { key: 'notes', label: 'Notes', type: 'longtext', maxLength: 500 },
  ],
};

export const CONTACTS_DEF: CollectionDef = {
  name: 'contacts',
  label: 'Contacts',
  idPrefix: 'CT',
  fields: [
    { key: 'client', label: 'Client', type: 'choice', required: true, options: [] },
    { key: 'name', label: 'Full name', type: 'text', required: true, maxLength: 80 },
    { key: 'role', label: 'Role', type: 'text', maxLength: 80 },
    { key: 'phone', label: 'Phone', type: 'text', maxLength: 40 },
    { key: 'email', label: 'Email', type: 'text', maxLength: 120, format: 'email' },
    { key: 'notes', label: 'Notes', type: 'longtext', maxLength: 500 },
  ],
};

export const PRICE_LISTS_DEF: CollectionDef = {
  name: 'price-lists',
  label: 'Price lists',
  idPrefix: 'PL',
  fields: [
    { key: 'name', label: 'Price list name', type: 'text', required: true, maxLength: 80 },
    { key: 'currency', label: 'Currency', type: 'choice', options: CURRENCY_OPTIONS },
    { key: 'notes', label: 'Notes', type: 'longtext', maxLength: 500 },
  ],
};

export const PRICES_DEF: CollectionDef = {
  name: 'prices',
  label: 'Prices',
  idPrefix: 'PR',
  fields: [
    { key: 'priceList', label: 'Price list', type: 'choice', required: true, options: [] },
    { key: 'product', label: 'Product', type: 'choice', required: true, options: [] },
    { key: 'price', label: 'Price per unit', type: 'number', required: true, min: 0 },
    { key: 'note', label: 'Note', type: 'text', maxLength: 160 },
  ],
};

const priceListLink = {
  collection: PRICE_LISTS_DEF.name,
  label: (data: { name?: unknown }) => String(data.name ?? ''),
};

export const CLIENT_LINKS: Links = { priceList: priceListLink };
export const CONTACT_LINKS: Links = {
  client: { collection: CLIENTS_DEF.name, label: (data) => String(data.name ?? '') },
};
export const PRICE_LINKS: Links = {
  priceList: priceListLink,
  /** Products belong to the Inventory department. */
  product: {
    moduleId: 'inventory',
    collection: 'products',
    label: (data, id) => `${String(data.name ?? '')} (${String(data.productId ?? id)})`,
  },
};

export const CLIENT_TABS: TabDef[] = [
  { id: '', label: 'Clients' },
  { id: 'contacts', label: 'Contacts' },
  { id: 'price-lists', label: 'Price lists' },
  { id: 'prices', label: 'Prices' },
];
