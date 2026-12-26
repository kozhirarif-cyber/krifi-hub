import type { CollectionDef } from '../../core/types';

/** The Admin department's own data. It lives in the admin data repository. */

/** The staff directory: one record per person, named after their GitHub username. */
export const USERS_DEF: CollectionDef = {
  name: 'users',
  label: 'Users',
  idPrefix: 'U',
  idField: 'username',
  fields: [
    { key: 'username', label: 'GitHub username', type: 'text', required: true, maxLength: 39 },
    { key: 'name', label: 'Full name', type: 'text', required: true, maxLength: 80 },
    { key: 'title', label: 'Job title', type: 'text', maxLength: 80 },
    { key: 'phone', label: 'Phone', type: 'text', maxLength: 40 },
    { key: 'email', label: 'Email', type: 'text', maxLength: 120, format: 'email' },
    { key: 'notes', label: 'Notes', type: 'longtext', maxLength: 500 },
  ],
};

/** Company settings are a single record with this fixed ID. */
export const SETTINGS_ID = 'company';

/** Sample list of currencies. The accountant confirms which ones the company uses. */
const CURRENCIES = ['USD', 'EUR', 'IQD', 'TRY', 'AED', 'GBP'];

export const SETTINGS_DEF: CollectionDef = {
  name: 'settings',
  label: 'Settings',
  idPrefix: 'S',
  fields: [
    { key: 'companyName', label: 'Company name', type: 'text', maxLength: 120 },
    { key: 'address', label: 'Address', type: 'longtext', maxLength: 300 },
    { key: 'phone', label: 'Phone', type: 'text', maxLength: 40 },
    { key: 'email', label: 'Email', type: 'text', maxLength: 120, format: 'email' },
    {
      key: 'currency',
      label: 'Currency',
      type: 'choice',
      options: CURRENCIES.map((code) => ({ value: code, label: code })),
    },
    { key: 'taxRate', label: 'Tax rate (%)', type: 'number', min: 0, max: 100 },
    { key: 'invoicePrefix', label: 'Invoice number prefix', type: 'text', maxLength: 10 },
    {
      key: 'invoiceNote',
      label: 'Note at the bottom of invoices',
      type: 'longtext',
      maxLength: 500,
    },
  ],
};

export interface AdminTab {
  id: string;
  label: string;
}

/** The first tab has an empty ID so that #/admin opens it. */
export const ADMIN_TABS: AdminTab[] = [
  { id: '', label: 'Users' },
  { id: 'access', label: 'Access' },
  { id: 'settings', label: 'Settings' },
  { id: 'log', label: 'Change log' },
];
