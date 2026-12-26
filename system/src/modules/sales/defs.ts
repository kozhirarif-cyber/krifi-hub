import type { CollectionDef } from '../../core/types';
import type { Links } from '../../ui/LinkedCollection';
import type { TabDef } from '../../ui/Tabs';

/** The Sales department's data. It lives in the sales data repository. */

/**
 * A sale is written once and never edited. To undo one it is cancelled, which
 * puts the stock back and cancels its invoice. The lines are kept as text.
 */
export const SALES_DEF: CollectionDef = {
  name: 'sales',
  label: 'Sales',
  idPrefix: 'S',
  fields: [
    { key: 'date', label: 'Date', type: 'date', required: true },
    { key: 'client', label: 'Client ID', type: 'text', required: true, maxLength: 64 },
    { key: 'clientName', label: 'Client', type: 'text', maxLength: 120 },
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
        { value: 'open', label: 'Open' },
        { value: 'cancelled', label: 'Cancelled' },
      ],
    },
    { key: 'invoice', label: 'Invoice number', type: 'text' },
    { key: 'stockPosted', label: 'Stock reduced', type: 'text' },
    { key: 'note', label: 'Note', type: 'longtext', maxLength: 500 },
  ],
};

const invoiceLink = {
  moduleId: 'invoices',
  collection: 'invoices',
  label: (data: { number?: unknown; clientName?: unknown }) =>
    `${String(data.number ?? '')} · ${String(data.clientName ?? '')}`,
};

export const PAYMENTS_DEF: CollectionDef = {
  name: 'payments',
  label: 'Payments',
  idPrefix: 'PAY',
  fields: [
    { key: 'date', label: 'Date', type: 'date', required: true },
    { key: 'invoice', label: 'Invoice', type: 'choice', required: true, options: [] },
    { key: 'amount', label: 'Amount received', type: 'number', required: true, min: 0 },
    {
      key: 'method',
      label: 'Paid by',
      type: 'choice',
      options: ['Cash', 'Bank transfer', 'Card', 'Cheque', 'Other'].map((method) => ({
        value: method,
        label: method,
      })),
    },
    { key: 'reference', label: 'Reference', type: 'text', maxLength: 80 },
    { key: 'note', label: 'Note', type: 'text', maxLength: 160, hideInTable: true },
  ],
};

export const RETURNS_DEF: CollectionDef = {
  name: 'returns',
  label: 'Returns',
  idPrefix: 'RET',
  fields: [
    { key: 'date', label: 'Date', type: 'date', required: true },
    { key: 'invoice', label: 'Invoice', type: 'choice', required: true, options: [] },
    { key: 'product', label: 'Product', type: 'choice', required: true, options: [] },
    { key: 'quantity', label: 'Quantity returned', type: 'number', required: true, min: 1 },
    { key: 'amount', label: 'Amount credited', type: 'number', required: true, min: 0 },
    {
      key: 'restock',
      label: 'Goods go back into stock',
      type: 'choice',
      required: true,
      options: [
        { value: 'yes', label: 'Yes, they can be sold again' },
        { value: 'no', label: 'No, they are damaged or expired' },
      ],
    },
    { key: 'reason', label: 'Reason', type: 'text', maxLength: 160, hideInTable: true },
  ],
};

export const PAYMENT_LINKS: Links = { invoice: invoiceLink };
export const RETURN_LINKS: Links = {
  invoice: invoiceLink,
  product: {
    moduleId: 'inventory',
    collection: 'products',
    label: (data, id) => `${String(data.name ?? '')} (${String(data.productId ?? id)})`,
  },
};

export const SALES_TABS: TabDef[] = [
  { id: '', label: 'Sales' },
  { id: 'payments', label: 'Payments' },
  { id: 'returns', label: 'Returns' },
];
