import { describe, expect, it } from 'vitest';
import { createRequest } from '../../core/actions';
import { optionsFrom, withOptions } from '../../core/lookups';
import { deleteRecord, validateData } from '../../core/records';
import { actor, t0, t1 } from '../../core/testHelpers';
import type { RecordData, RecordEnvelope } from '../../core/types';
import { MOVEMENTS_DEF, PRODUCTS_DEF } from './defs';
import {
  batchLevels,
  movementProblem,
  onHand,
  signedQuantity,
  stockLevels,
  stockToCsv,
  totalValue,
} from './stock';

function product(productId: string, extra: RecordData = {}): RecordEnvelope {
  const data = { productId, name: `Product ${productId}`, unit: 'Case', ...extra };
  return createRequest(PRODUCTS_DEF, data, actor, t0).record;
}

let counter = 0;
function move(productId: string, type: string, quantity: number, extra: RecordData = {}) {
  counter += 1;
  const data = { date: '2026-12-01', product: productId, type, quantity, ...extra };
  return createRequest(MOVEMENTS_DEF, data, actor, new Date(t0.getTime() + counter)).record;
}

describe('stock on hand', () => {
  it('adds stock in and corrections, and subtracts everything that leaves', () => {
    expect(signedQuantity({ type: 'in', quantity: 5 })).toBe(5);
    expect(signedQuantity({ type: 'damaged', quantity: 2 })).toBe(-2);
    expect(signedQuantity({ type: 'unknown', quantity: 2 })).toBe(0);
    const movements = [
      move('a', 'in', 10),
      move('a', 'out', 3),
      move('a', 'damaged', 1),
      move('a', 'adjust-add', 2),
      move('a', 'adjust-remove', 0.5),
      move('b', 'in', 99),
    ];
    expect(onHand(movements, 'a')).toBe(7.5);
    expect(onHand(movements, 'a', movements[1].id)).toBe(10.5);
  });

  it('ignores deleted movements', () => {
    const gone = deleteRecord(move('a', 'out', 4), actor, t1);
    expect(onHand([move('a', 'in', 10), gone], 'a')).toBe(10);
  });

  it('reports each product with its status and value', () => {
    const products = [
      product('ok', { reorderLevel: 2, costPrice: 1.5 }),
      product('low', { reorderLevel: 5 }),
      product('out'),
      product('neg', { costPrice: 10 }),
      deleteRecord(product('old'), actor, t1),
    ];
    const movements = [
      move('ok', 'in', 10),
      move('low', 'in', 5),
      move('neg', 'out', 1),
      move('old', 'in', 1),
    ];
    const levels = stockLevels(products, movements);
    expect(levels.map((l) => [l.code, l.onHand, l.status, l.value])).toEqual([
      ['low', 5, 'low', null],
      ['neg', -1, 'negative', 0],
      ['ok', 10, 'ok', 15],
      ['out', 0, 'out', null],
    ]);
    expect(totalValue(levels)).toBe(15);
    expect(stockToCsv(levels).split('\r\n')[1]).toBe('low,Product low,5,Case,5,,low');
  });
});

describe('stock leaving', () => {
  const stored = [move('a', 'in', 5), move('a', 'out', 2)].map((record) => ({
    record,
    revision: 'r',
  }));

  it('refuses more than is in stock and explains why', () => {
    expect(movementProblem({ product: 'a', type: 'out', quantity: 3 }, stored, null)).toBeNull();
    expect(movementProblem({ product: 'a', type: 'out', quantity: 4 }, stored, null)).toMatch(
      /Only 3 in stock/,
    );
    expect(movementProblem({ product: 'b', type: 'damaged', quantity: 1 }, stored, null)).toMatch(
      /Only 0 in stock/,
    );
  });

  it('never blocks stock coming in, and leaves the edited movement out of the count', () => {
    expect(movementProblem({ product: 'b', type: 'in', quantity: 9 }, stored, null)).toBeNull();
    const editing = stored[1].record.id;
    expect(movementProblem({ product: 'a', type: 'out', quantity: 5 }, stored, editing)).toBeNull();
    expect(movementProblem({ product: 'a', type: 'out', quantity: 6 }, stored, editing)).toMatch(
      /Only 5/,
    );
  });
});

describe('batches and expiry', () => {
  const products = [product('a')];

  it('takes unassigned stock out of the batch that expires first', () => {
    const movements = [
      move('a', 'in', 10, { batch: 'LATE', expiry: '2027-06-30' }),
      move('a', 'in', 10, { batch: 'EARLY', expiry: '2027-01-15' }),
      move('a', 'in', 4),
      move('a', 'out', 12),
      move('a', 'out', 3, { batch: 'LATE' }),
    ];
    const rows = batchLevels(products, movements, '2026-12-26');
    expect(rows.map((r) => [r.batch, r.remaining, r.daysLeft, r.status])).toEqual([
      ['LATE', 5, 186, 'ok'],
      ['', 4, null, 'no-date'],
    ]);
  });

  it('marks expired stock and stock that expires soon', () => {
    const movements = [
      move('a', 'in', 1, { batch: 'OLD', expiry: '2026-12-01' }),
      move('a', 'in', 1, { batch: 'SOON', expiry: '2027-01-20' }),
      move('a', 'in', 1, { batch: 'SOON', expiry: '2027-01-10' }),
    ];
    const rows = batchLevels(products, movements, '2026-12-26', 30);
    expect(rows.map((r) => [r.batch, r.expiry, r.remaining, r.status])).toEqual([
      ['OLD', '2026-12-01', 1, 'expired'],
      ['SOON', '2027-01-10', 2, 'soon'],
    ]);
  });

  it('moves the overflow of a batch to the next one', () => {
    const movements = [
      move('a', 'in', 2, { batch: 'B1', expiry: '2027-01-01' }),
      move('a', 'in', 5, { batch: 'B2', expiry: '2027-02-01' }),
      move('a', 'out', 3, { batch: 'B1' }),
    ];
    expect(
      batchLevels(products, movements, '2026-12-26').map((r) => [r.batch, r.remaining]),
    ).toEqual([['B2', 4]]);
  });
});

describe('linked fields', () => {
  it('offers the records of another list as choices', () => {
    const stored = [
      { record: product('b2', { name: 'Beta' }), revision: 'r' },
      { record: deleteRecord(product('a1', { name: 'Alpha' }), actor, t1), revision: 'r' },
      { record: product('c3', { name: ' ' }), revision: 'r' },
    ];
    const options = optionsFrom(stored, (data) => String(data.name));
    expect(options).toEqual([
      { value: 'a1', label: 'Alpha (deleted)' },
      { value: 'b2', label: 'Beta' },
      { value: 'c3', label: 'c3' },
    ]);
    const def = withOptions(MOVEMENTS_DEF, { product: options });
    const data = { date: '2026-12-01', product: 'b2', type: 'in', quantity: 1 };
    expect(validateData(def, data)).toEqual({});
    expect(validateData(def, { ...data, product: 'zz' })).toHaveProperty('product');
    expect(validateData(MOVEMENTS_DEF, data)).toHaveProperty('product');
    expect(validateData(def, { ...data, quantity: 0 }).quantity).toBe(
      'Quantity must be 1 or more.',
    );
  });
});
