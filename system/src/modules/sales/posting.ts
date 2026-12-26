import { createRequest, updateRequest } from '../../core/actions';
import { ConflictError } from '../../core/types';
import type {
  Actor,
  RecordData,
  RecordEnvelope,
  RecordStore,
  SaveRequest,
  StoredRecord,
} from '../../core/types';
import { INVOICES_DEF } from '../invoices/defs';
import { MOVEMENTS_DEF } from '../inventory/defs';
import { RETURNS_DEF, SALES_DEF } from './defs';
import { parseLines, serializeLines, totals } from './lines';
import type { SaleDraft } from './lines';

/**
 * What a sale sets off in other departments: stock leaves Inventory and an
 * invoice appears in Invoices. Every step can safely be repeated, because the
 * records it writes have IDs worked out from the sale. A step that already
 * happened is recognised and skipped.
 */

/** The name and address block of the seller or the client on an invoice. */
export interface Party {
  id: string;
  name: string;
  address: string;
  phone: string;
  email: string;
  taxNumber: string;
}

export const NO_PARTY: Party = {
  id: '',
  name: '',
  address: '',
  phone: '',
  email: '',
  taxNumber: '',
};

export function partyFrom(record: RecordEnvelope | null, nameKey: string): Party {
  if (!record) return NO_PARTY;
  const text = (key: string) => String(record.data[key] ?? '');
  return {
    id: record.id,
    name: text(nameKey),
    address: text('address'),
    phone: text('phone'),
    email: text('email'),
    taxNumber: text('taxNumber'),
  };
}

export function saleRequest(draft: SaleDraft, clientName: string, actor: Actor, now: Date) {
  const sums = totals(draft.lines, draft.discount, draft.taxRate);
  const data: RecordData = {
    date: draft.date,
    client: draft.client,
    clientName,
    lines: serializeLines(draft.lines),
    subtotal: sums.subtotal,
    discount: sums.discount,
    taxRate: draft.taxRate,
    tax: sums.tax,
    total: sums.total,
    currency: draft.currency,
    status: 'open',
    invoice: '',
    stockPosted: 'no',
    note: draft.note,
  };
  return createRequest(SALES_DEF, data, actor, now);
}

/** One stock movement per line. With reverse, the movements that put the stock back. */
export function movementRequests(
  sale: RecordEnvelope,
  actor: Actor,
  now: Date,
  reverse = false,
): SaveRequest[] {
  return parseLines(sale.data.lines).map((line, index) => {
    const data: RecordData = {
      date: reverse ? now.toISOString().slice(0, 10) : sale.data.date,
      product: line.product,
      type: reverse ? 'in' : 'out',
      quantity: line.quantity,
      note: reverse ? `Cancelled sale ${sale.id}` : `Sale ${sale.id}`,
    };
    const id = `${sale.id}-${index + 1}${reverse ? '-R' : ''}`;
    return createRequest(MOVEMENTS_DEF, data, actor, now, id);
  });
}

/** The next free number after the highest one in use, such as INV-0007. */
export function nextInvoiceNumber(existingIds: string[], prefix: string): string {
  const clean = prefix.replace(/[^A-Za-z0-9]/g, '').toUpperCase() || 'INV';
  const pattern = new RegExp(`^${clean.toLowerCase()}-(\\d+)$`);
  const highest = existingIds.reduce((max, id) => {
    const match = pattern.exec(id.toLowerCase());
    return match ? Math.max(max, Number(match[1])) : max;
  }, 0);
  return `${clean}-${String(highest + 1).padStart(4, '0')}`;
}

export function invoiceRequest(
  sale: RecordEnvelope,
  number: string,
  seller: Party,
  client: Party,
  actor: Actor,
  now: Date,
): SaveRequest {
  const copy = (key: string) => sale.data[key] ?? null;
  const data: RecordData = {
    number,
    date: copy('date'),
    sale: sale.id,
    client: copy('client'),
    clientName: client.name || copy('clientName'),
    clientAddress: client.address,
    clientPhone: client.phone,
    clientTaxNumber: client.taxNumber,
    sellerName: seller.name,
    sellerAddress: seller.address,
    sellerPhone: seller.phone,
    sellerEmail: seller.email,
    lines: copy('lines'),
    subtotal: copy('subtotal'),
    discount: copy('discount'),
    taxRate: copy('taxRate'),
    tax: copy('tax'),
    total: copy('total'),
    currency: copy('currency'),
    status: 'issued',
    note: copy('note'),
  };
  return createRequest(INVOICES_DEF, data, actor, now);
}

/** The stores a sale touches. A store is null when this person cannot edit it. */
export interface SaleStores {
  sales: RecordStore;
  inventory: RecordStore | null;
  invoices: RecordStore | null;
}

export interface SaleContext {
  stores: SaleStores;
  actor: Actor;
  seller: Party;
  client: Party;
  invoicePrefix: string;
}

export interface SaleOutcome {
  sale: StoredRecord;
  /** What could not be done, in plain words. Empty when everything is complete. */
  problems: string[];
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : 'Something went wrong.';
}

/** Saves each request; one that already exists counts as done. */
async function saveOnce(store: RecordStore, requests: SaveRequest[]): Promise<void> {
  for (const request of requests) {
    try {
      await store.save(request);
    } catch (error) {
      if (!(error instanceof ConflictError)) throw error;
    }
  }
}

/** Makes the invoice of a sale, or finds the one that was already made. */
async function issueInvoice(
  store: RecordStore,
  sale: RecordEnvelope,
  context: SaleContext,
  now: Date,
): Promise<string> {
  const existing = await store.list(INVOICES_DEF.name);
  const made = existing.find((stored) => stored.record.data.sale === sale.id);
  if (made) return String(made.record.data.number);
  const taken = existing.map((stored) => stored.record.id);
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const number = nextInvoiceNumber(taken, context.invoicePrefix);
    try {
      const { seller, client, actor } = context;
      await store.save(invoiceRequest(sale, number, seller, client, actor, now));
      return number;
    } catch (error) {
      if (!(error instanceof ConflictError)) throw error;
      taken.push(number.toLowerCase());
    }
  }
  throw new Error('Could not find a free invoice number. Try again.');
}

/** Carries out whatever a sale still needs: reducing stock and making its invoice. */
export async function completeSale(
  context: SaleContext,
  stored: StoredRecord,
  now: Date,
): Promise<SaleOutcome> {
  const { stores, actor } = context;
  const data: RecordData = { ...stored.record.data };
  const problems: string[] = [];
  if (data.stockPosted !== 'yes') {
    if (!stores.inventory) problems.push('Stock was not reduced: you cannot edit Inventory.');
    else {
      try {
        await saveOnce(stores.inventory, movementRequests(stored.record, actor, now));
        data.stockPosted = 'yes';
      } catch (error) {
        problems.push(`Stock was not fully reduced: ${messageOf(error)}`);
      }
    }
  }
  if (!data.invoice) {
    if (!stores.invoices) problems.push('No invoice was made: you cannot edit Invoices.');
    else {
      try {
        data.invoice = await issueInvoice(stores.invoices, stored.record, context, now);
      } catch (error) {
        problems.push(`No invoice was made: ${messageOf(error)}`);
      }
    }
  }
  const changed =
    data.stockPosted !== stored.record.data.stockPosted ||
    data.invoice !== stored.record.data.invoice;
  if (!changed) return { sale: stored, problems };
  const sale = await stores.sales.save(updateRequest(SALES_DEF, stored, data, actor, now));
  return { sale, problems };
}

async function cancelInvoice(store: RecordStore, sale: RecordEnvelope, actor: Actor, now: Date) {
  const invoices = await store.list(INVOICES_DEF.name);
  const made = invoices.find((stored) => stored.record.data.sale === sale.id);
  if (!made || made.record.data.status === 'cancelled') return;
  const data = { ...made.record.data, status: 'cancelled' };
  await store.save(updateRequest(INVOICES_DEF, made, data, actor, now));
}

/**
 * Cancels a sale: puts its stock back, cancels its invoice, then marks the
 * sale. If a step fails the sale stays open, and cancelling can be tried again.
 */
export async function cancelSale(
  context: SaleContext,
  stored: StoredRecord,
  now: Date,
): Promise<SaleOutcome> {
  const { stores, actor } = context;
  const sale = stored.record;
  if (sale.data.status === 'cancelled') return { sale: stored, problems: [] };
  const problems: string[] = [];
  try {
    if (sale.data.stockPosted === 'yes') {
      if (!stores.inventory) problems.push('Stock was not put back: you cannot edit Inventory.');
      else await saveOnce(stores.inventory, movementRequests(sale, actor, now, true));
    }
    if (sale.data.invoice) {
      if (!stores.invoices) problems.push('The invoice was not cancelled: no edit access.');
      else await cancelInvoice(stores.invoices, sale, actor, now);
    }
  } catch (error) {
    problems.push(messageOf(error));
  }
  if (problems.length > 0) return { sale: stored, problems };
  const data = { ...sale.data, status: 'cancelled' };
  const saved = await stores.sales.save(updateRequest(SALES_DEF, stored, data, actor, now));
  return { sale: saved, problems };
}

/** Puts returned goods back into stock. Used after a return is added. */
export async function restockReturn(
  inventory: RecordStore | null,
  record: RecordEnvelope,
  actor: Actor,
  now: Date,
): Promise<string | null> {
  if (record.collection !== RETURNS_DEF.name || record.data.restock !== 'yes') return null;
  if (!inventory) return 'stock was not increased, because you cannot edit Inventory.';
  const data: RecordData = {
    date: record.data.date,
    product: record.data.product,
    type: 'in',
    quantity: record.data.quantity,
    note: `Return ${record.id}`,
  };
  try {
    await saveOnce(inventory, [createRequest(MOVEMENTS_DEF, data, actor, now, `${record.id}-R`)]);
    return null;
  } catch (error) {
    return `stock was not increased: ${messageOf(error)}`;
  }
}
