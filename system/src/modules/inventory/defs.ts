import { CURRENCY_OPTIONS } from '../../core/currencies';
import type { CollectionDef } from '../../core/types';
import type { Link } from '../../ui/LinkedCollection';
import type { TabDef } from '../../ui/Tabs';
import { MOVEMENT_TYPES } from './stock';

/** The Inventory department's data. It lives in the inventory data repository. */

export const SUPPLIERS_DEF: CollectionDef = {
  name: 'suppliers',
  label: 'Suppliers',
  idPrefix: 'SUP',
  fields: [
    { key: 'name', label: 'Supplier name', type: 'text', required: true, maxLength: 120 },
    { key: 'country', label: 'Country', type: 'text', maxLength: 60 },
    { key: 'contact', label: 'Contact person', type: 'text', maxLength: 80 },
    { key: 'phone', label: 'Phone', type: 'text', maxLength: 40 },
    { key: 'email', label: 'Email', type: 'text', maxLength: 120, format: 'email' },
    { key: 'terms', label: 'Payment terms', type: 'text', maxLength: 120, hideInTable: true },
    { key: 'notes', label: 'Notes', type: 'longtext', maxLength: 500 },
  ],
};

/** Sample list of stock units. The warehouse lead confirms the final list. */
const UNITS = ['Case', 'Box', 'Bag', 'Bottle', 'Can', 'Pack', 'Piece', 'Pallet'];

export const PRODUCTS_DEF: CollectionDef = {
  name: 'products',
  label: 'Products',
  idPrefix: 'P',
  idField: 'productId',
  fields: [
    { key: 'productId', label: 'Product ID', type: 'text', required: true, maxLength: 20 },
    { key: 'name', label: 'Product name', type: 'text', required: true, maxLength: 120 },
    { key: 'brand', label: 'Brand', type: 'text', maxLength: 80 },
    { key: 'type', label: 'Type', type: 'text', maxLength: 60 },
    { key: 'range', label: 'Range', type: 'text', maxLength: 60, hideInTable: true },
    { key: 'pack', label: 'Pack size', type: 'text', maxLength: 60 },
    { key: 'code', label: 'Maker’s code', type: 'text', maxLength: 80, hideInTable: true },
    { key: 'barcode', label: 'Barcode', type: 'text', maxLength: 40, hideInTable: true },
    { key: 'supplier', label: 'Supplier', type: 'choice', options: [] },
    {
      key: 'unit',
      label: 'Stock is counted in',
      type: 'choice',
      required: true,
      options: UNITS.map((unit) => ({ value: unit, label: unit })),
    },
    { key: 'costPrice', label: 'Cost price per unit', type: 'number', min: 0, hideInTable: true },
    { key: 'sellPrice', label: 'Selling price per unit', type: 'number', min: 0 },
    { key: 'reorderLevel', label: 'Reorder when stock falls to', type: 'number', min: 0 },
    { key: 'notes', label: 'Notes', type: 'longtext', maxLength: 500 },
  ],
};

export const SHIPMENTS_DEF: CollectionDef = {
  name: 'shipments',
  label: 'Shipments',
  idPrefix: 'SH',
  fields: [
    { key: 'reference', label: 'Reference', type: 'text', required: true, maxLength: 60 },
    { key: 'supplier', label: 'Supplier', type: 'choice', required: true, options: [] },
    {
      key: 'status',
      label: 'Status',
      type: 'choice',
      required: true,
      options: [
        { value: 'ordered', label: 'Ordered' },
        { value: 'in-transit', label: 'On the way' },
        { value: 'customs', label: 'At customs' },
        { value: 'received', label: 'Received' },
        { value: 'cancelled', label: 'Cancelled' },
      ],
    },
    { key: 'orderDate', label: 'Order date', type: 'date' },
    { key: 'expectedDate', label: 'Expected arrival', type: 'date' },
    { key: 'arrivedDate', label: 'Arrived on', type: 'date' },
    {
      key: 'transport',
      label: 'Transport details',
      type: 'text',
      maxLength: 120,
      hideInTable: true,
    },
    { key: 'totalCost', label: 'Total cost', type: 'number', min: 0, hideInTable: true },
    {
      key: 'currency',
      label: 'Currency',
      type: 'choice',
      options: CURRENCY_OPTIONS,
      hideInTable: true,
    },
    { key: 'notes', label: 'Notes', type: 'longtext', maxLength: 500 },
  ],
};

export const MOVEMENTS_DEF: CollectionDef = {
  name: 'movements',
  label: 'Stock movements',
  idPrefix: 'M',
  fields: [
    { key: 'date', label: 'Date', type: 'date', required: true },
    { key: 'product', label: 'Product', type: 'choice', required: true, options: [] },
    {
      key: 'type',
      label: 'What happened',
      type: 'choice',
      required: true,
      options: MOVEMENT_TYPES,
    },
    { key: 'quantity', label: 'Quantity', type: 'number', required: true, min: 1 },
    { key: 'batch', label: 'Batch number', type: 'text', maxLength: 40 },
    { key: 'expiry', label: 'Expiry date', type: 'date' },
    { key: 'shipment', label: 'Shipment', type: 'choice', options: [], hideInTable: true },
    { key: 'note', label: 'Note', type: 'text', maxLength: 160, hideInTable: true },
  ],
};

const supplierLink: Link = {
  collection: SUPPLIERS_DEF.name,
  label: (data) => String(data.name ?? ''),
};

export const PRODUCT_LINKS: Record<string, Link> = { supplier: supplierLink };
export const SHIPMENT_LINKS: Record<string, Link> = { supplier: supplierLink };
export const MOVEMENT_LINKS: Record<string, Link> = {
  product: {
    collection: PRODUCTS_DEF.name,
    label: (data, id) => `${String(data.name ?? '')} (${String(data.productId ?? id)})`,
  },
  shipment: {
    collection: SHIPMENTS_DEF.name,
    label: (data) => String(data.reference ?? ''),
  },
};

export const INVENTORY_TABS: TabDef[] = [
  { id: '', label: 'Stock' },
  { id: 'movements', label: 'Stock in and out' },
  { id: 'products', label: 'Products' },
  { id: 'suppliers', label: 'Suppliers' },
  { id: 'shipments', label: 'Shipments' },
];
