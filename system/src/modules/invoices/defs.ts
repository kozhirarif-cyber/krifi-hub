import type { CollectionDef } from '../../core/types';
import type { TabDef } from '../../ui/Tabs';

/** The Invoices department's data. It lives in the invoices data repository. */

/**
 * An invoice is a snapshot: it copies the seller, the client and the lines at
 * the moment of the sale, so later changes elsewhere never alter it.
 */
export const INVOICES_DEF: CollectionDef = {
  name: 'invoices',
  label: 'Invoices',
  idPrefix: 'INV',
  idField: 'number',
  fields: [
    { key: 'number', label: 'Invoice number', type: 'text', required: true, maxLength: 30 },
    { key: 'date', label: 'Date', type: 'date', required: true },
    { key: 'sale', label: 'Sale', type: 'text', maxLength: 64 },
    { key: 'client', label: 'Client ID', type: 'text', maxLength: 64 },
    { key: 'clientName', label: 'Client', type: 'text', maxLength: 120 },
    { key: 'clientAddress', label: 'Client address', type: 'longtext' },
    { key: 'clientPhone', label: 'Client phone', type: 'text' },
    { key: 'clientTaxNumber', label: 'Client tax number', type: 'text' },
    { key: 'sellerName', label: 'Seller', type: 'text' },
    { key: 'sellerAddress', label: 'Seller address', type: 'longtext' },
    { key: 'sellerPhone', label: 'Seller phone', type: 'text' },
    { key: 'sellerEmail', label: 'Seller email', type: 'text' },
    { key: 'lines', label: 'Lines', type: 'longtext' },
    { key: 'subtotal', label: 'Subtotal', type: 'number' },
    { key: 'discount', label: 'Discount', type: 'number' },
    { key: 'taxRate', label: 'Tax rate (%)', type: 'number' },
    { key: 'tax', label: 'Tax', type: 'number' },
    { key: 'total', label: 'Total', type: 'number' },
    { key: 'currency', label: 'Currency', type: 'text' },
    {
      key: 'status',
      label: 'Status',
      type: 'choice',
      required: true,
      options: [
        { value: 'issued', label: 'Issued' },
        { value: 'cancelled', label: 'Cancelled' },
      ],
    },
    { key: 'note', label: 'Note', type: 'longtext' },
  ],
};

/** The invoice layout is a single record with this fixed ID. */
export const LAYOUT_ID = 'layout';

const YES_NO = [
  { value: 'yes', label: 'Yes' },
  { value: 'no', label: 'No' },
];

export const LAYOUT_DEF: CollectionDef = {
  name: 'settings',
  label: 'Invoice layout',
  idPrefix: 'S',
  fields: [
    {
      key: 'template',
      label: 'Style',
      type: 'choice',
      options: [
        { value: 'classic', label: 'Classic: plain, with a ruled table' },
        { value: 'modern', label: 'Modern: coloured heading bar' },
        { value: 'compact', label: 'Compact: small type, fits more lines' },
      ],
    },
    {
      key: 'paper',
      label: 'Paper size',
      type: 'choice',
      options: [
        { value: 'A4', label: 'A4' },
        { value: 'A5', label: 'A5' },
        { value: 'letter', label: 'Letter' },
      ],
    },
    { key: 'title', label: 'Heading (sample: Invoice)', type: 'text', maxLength: 40 },
    { key: 'showProductId', label: 'Show product IDs', type: 'choice', options: YES_NO },
    { key: 'showUnit', label: 'Show the unit column', type: 'choice', options: YES_NO },
    { key: 'showSignatures', label: 'Show signature lines', type: 'choice', options: YES_NO },
    { key: 'footer', label: 'Text at the bottom', type: 'longtext', maxLength: 500 },
  ],
};

export const INVOICE_TABS: TabDef[] = [
  { id: '', label: 'Invoices' },
  { id: 'layout', label: 'Layout' },
];
