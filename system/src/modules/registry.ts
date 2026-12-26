import type { CollectionDef } from '../core/types';

/**
 * Every department is one entry here, with its own private data repository.
 * A department can be moved elsewhere by taking its folder and its repository.
 */
export interface ModuleDef {
  id: string;
  name: string;
  repo: string;
  phase: number;
  description: string;
  /** Every list this department keeps, for full backups. */
  collections: string[];
}

export const MODULES: ModuleDef[] = [
  {
    id: 'admin',
    name: 'Admin',
    repo: 'krifi-data-admin',
    phase: 1,
    description: 'Users, access per department, settings and the change log.',
    collections: ['users', 'settings', 'access', 'system-check'],
  },
  {
    id: 'inventory',
    name: 'Inventory',
    repo: 'krifi-data-inventory',
    phase: 2,
    description: 'Products, suppliers, import shipments, stock in and out.',
    collections: ['products', 'suppliers', 'shipments', 'movements', 'access'],
  },
  {
    id: 'clients',
    name: 'Client data',
    repo: 'krifi-data-clients',
    phase: 3,
    description: 'Customer records, contacts and price lists.',
    collections: ['clients', 'contacts', 'price-lists', 'prices', 'access'],
  },
  {
    id: 'sales',
    name: 'Sales',
    repo: 'krifi-data-sales',
    phase: 4,
    description: 'Sales entry, payments and returns.',
    collections: ['sales', 'payments', 'returns', 'access'],
  },
  {
    id: 'invoices',
    name: 'Invoices',
    repo: 'krifi-data-invoices',
    phase: 4,
    description: 'Numbered invoices created from sales, in the layout you choose.',
    collections: ['invoices', 'settings', 'access'],
  },
];

export function findModule(id: string): ModuleDef | undefined {
  return MODULES.find((module) => module.id === id);
}

/** The module whose repository holds the system-check records. */
export const SYSTEM_CHECK_MODULE = 'admin';

/** A small test collection that proves sign-in, saving, the log and import/export. */
export const SYSTEM_CHECK_DEF: CollectionDef = {
  name: 'system-check',
  label: 'Test records',
  idPrefix: 'T',
  fields: [
    { key: 'title', label: 'Title', type: 'text', required: true, maxLength: 80 },
    { key: 'quantity', label: 'Quantity', type: 'number', min: 0 },
    { key: 'date', label: 'Date', type: 'date' },
    { key: 'details', label: 'Details', type: 'longtext', maxLength: 500 },
  ],
};
