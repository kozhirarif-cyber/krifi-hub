import { toCsv } from '../../core/csv';
import type { FieldOption, RecordData, RecordEnvelope, StoredRecord } from '../../core/types';

/** Stock is never typed in directly: it is the sum of every stock movement. */

export const MOVEMENT_TYPES: FieldOption[] = [
  { value: 'in', label: 'Stock in (received)' },
  { value: 'out', label: 'Stock out (sold or sent)' },
  { value: 'damaged', label: 'Damaged or expired' },
  { value: 'adjust-add', label: 'Count correction: add' },
  { value: 'adjust-remove', label: 'Count correction: remove' },
];

const SIGN: Record<string, number> = {
  in: 1,
  'adjust-add': 1,
  out: -1,
  damaged: -1,
  'adjust-remove': -1,
};

const DAY = 24 * 60 * 60 * 1000;

function numberOf(value: RecordData[string] | undefined): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function round(value: number): number {
  return Math.round(value * 100) / 100;
}

/** A movement's effect on stock: positive adds, negative removes. */
export function signedQuantity(data: RecordData): number {
  return (SIGN[String(data.type)] ?? 0) * (numberOf(data.quantity) ?? 0);
}

/** How much of a product is in stock, optionally leaving one movement out. */
export function onHand(movements: RecordEnvelope[], productId: string, exceptId?: string): number {
  const total = movements
    .filter((m) => !m.deletedAt && m.data.product === productId && m.id !== exceptId)
    .reduce((sum, m) => sum + signedQuantity(m.data), 0);
  return round(total);
}

export type StockStatus = 'ok' | 'low' | 'out' | 'negative';

export interface StockLevel {
  productId: string;
  code: string;
  name: string;
  unit: string;
  onHand: number;
  reorderLevel: number | null;
  /** On-hand quantity at cost price, or null when the product has no cost price. */
  value: number | null;
  status: StockStatus;
}

function statusOf(quantity: number, reorderLevel: number | null): StockStatus {
  if (quantity < 0) return 'negative';
  if (quantity === 0) return 'out';
  return reorderLevel !== null && quantity <= reorderLevel ? 'low' : 'ok';
}

/** One line per active product, with what is in stock and whether it needs attention. */
export function stockLevels(products: RecordEnvelope[], movements: RecordEnvelope[]): StockLevel[] {
  return products
    .filter((product) => !product.deletedAt)
    .map((product) => {
      const quantity = onHand(movements, product.id);
      const cost = numberOf(product.data.costPrice);
      const reorderLevel = numberOf(product.data.reorderLevel);
      return {
        productId: product.id,
        code: String(product.data.productId ?? product.id),
        name: String(product.data.name ?? ''),
        unit: String(product.data.unit ?? ''),
        onHand: quantity,
        reorderLevel,
        value: cost === null ? null : round(Math.max(quantity, 0) * cost),
        status: statusOf(quantity, reorderLevel),
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function totalValue(levels: StockLevel[]): number {
  return round(levels.reduce((sum, level) => sum + (level.value ?? 0), 0));
}

/** Stops stock from leaving that is not there. Used as the movements' save rule. */
export function movementProblem(
  data: RecordData,
  records: StoredRecord[],
  editingId: string | null,
): string | null {
  const change = signedQuantity(data);
  if (change >= 0) return null;
  const movements = records.map((stored) => stored.record);
  const available = onHand(movements, String(data.product ?? ''), editingId ?? undefined);
  if (available + change >= 0) return null;
  return `Only ${available} in stock for this product, so ${-change} cannot leave. Record the stock in first, or lower the quantity.`;
}

export type BatchStatus = 'expired' | 'soon' | 'ok' | 'no-date';

export interface BatchLevel {
  productId: string;
  code: string;
  name: string;
  /** Empty for stock that came in without a batch number. */
  batch: string;
  expiry: string | null;
  remaining: number;
  daysLeft: number | null;
  status: BatchStatus;
}

interface Batch {
  batch: string;
  expiry: string | null;
  quantity: number;
}

function earliest(a: string | null, b: string | null): string | null {
  if (!a || !b) return a ?? b;
  return a < b ? a : b;
}

/** Sorts by expiry date, soonest first; stock without a date goes last. */
function byExpiry(a: Batch, b: Batch): number {
  if (a.expiry !== b.expiry) {
    if (!a.expiry) return 1;
    if (!b.expiry) return -1;
    return a.expiry < b.expiry ? -1 : 1;
  }
  return a.batch.localeCompare(b.batch);
}

/**
 * What is left of each batch of one product. Stock that leaves with a batch
 * number comes off that batch; anything else is assumed to leave from the
 * batch that expires first.
 */
function remainingBatches(movements: RecordEnvelope[]): Batch[] {
  const batches = new Map<string, Batch>();
  let unassigned = 0;
  for (const m of movements.filter((item) => signedQuantity(item.data) > 0)) {
    const name = String(m.data.batch ?? '').trim();
    const batch = batches.get(name) ?? { batch: name, expiry: null, quantity: 0 };
    batch.quantity += signedQuantity(m.data);
    batch.expiry = earliest(batch.expiry, m.data.expiry ? String(m.data.expiry) : null);
    batches.set(name, batch);
  }
  for (const m of movements.filter((item) => signedQuantity(item.data) < 0)) {
    const batch = batches.get(String(m.data.batch ?? '').trim());
    const leaving = -signedQuantity(m.data);
    const direct = batch && batch.batch ? Math.min(batch.quantity, leaving) : 0;
    if (batch) batch.quantity -= direct;
    unassigned += leaving - direct;
  }
  const ordered = [...batches.values()].sort(byExpiry);
  for (const batch of ordered) {
    const taken = Math.min(batch.quantity, unassigned);
    batch.quantity -= taken;
    unassigned -= taken;
  }
  return ordered.filter((batch) => round(batch.quantity) > 0);
}

function batchStatus(daysLeft: number | null, soonDays: number): BatchStatus {
  if (daysLeft === null) return 'no-date';
  if (daysLeft < 0) return 'expired';
  return daysLeft <= soonDays ? 'soon' : 'ok';
}

/** What is left per batch, soonest expiry first. `today` is a date like 2026-12-31. */
export function batchLevels(
  products: RecordEnvelope[],
  movements: RecordEnvelope[],
  today: string,
  soonDays = 60,
): BatchLevel[] {
  const active = movements.filter((m) => !m.deletedAt);
  const rows: BatchLevel[] = [];
  for (const product of products.filter((item) => !item.deletedAt)) {
    const own = active.filter((m) => m.data.product === product.id);
    for (const batch of remainingBatches(own)) {
      const daysLeft = batch.expiry
        ? Math.round((Date.parse(batch.expiry) - Date.parse(today)) / DAY)
        : null;
      rows.push({
        productId: product.id,
        code: String(product.data.productId ?? product.id),
        name: String(product.data.name ?? ''),
        batch: batch.batch,
        expiry: batch.expiry,
        remaining: round(batch.quantity),
        daysLeft,
        status: batchStatus(daysLeft, soonDays),
      });
    }
  }
  return rows.sort((a, b) => byExpiry(toBatch(a), toBatch(b)) || a.name.localeCompare(b.name));
}

function toBatch(row: BatchLevel): Batch {
  return { batch: '', expiry: row.expiry, quantity: row.remaining };
}

export function stockToCsv(levels: StockLevel[]): string {
  const columns = ['productId', 'name', 'onHand', 'unit', 'reorderLevel', 'value', 'status'];
  const rows = levels.map((level) => ({ ...level, productId: level.code }));
  return toCsv(columns, rows);
}
