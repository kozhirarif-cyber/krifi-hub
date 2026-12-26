import { describe, expect, it } from 'vitest';
import { createRequest } from '../../core/actions';
import { withoutLinks } from '../../core/lookups';
import { deleteRecord, validateData } from '../../core/records';
import { actor, t0, t1 } from '../../core/testHelpers';
import type { RecordData, RecordEnvelope } from '../../core/types';
import { PRODUCTS_DEF } from '../inventory/defs';
import { CLIENTS_DEF, PRICES_DEF } from './defs';
import { listPrice, priceProblem, unitPrice } from './pricing';

let counter = 0;
function price(priceList: string, product: string, amount: number): RecordEnvelope {
  counter += 1;
  const at = new Date(t0.getTime() + counter);
  return createRequest(PRICES_DEF, { priceList, product, price: amount }, actor, at).record;
}

function client(data: RecordData): RecordEnvelope {
  return createRequest(CLIENTS_DEF, { name: 'Sample Client', status: 'active', ...data }, actor, t0)
    .record;
}

function product(productId: string, sellPrice: number | null): RecordEnvelope {
  const data = { productId, name: 'Sample', unit: 'Case', sellPrice };
  return createRequest(PRODUCTS_DEF, data, actor, t0).record;
}

describe('prices', () => {
  const prices = [price('hotels', 'a', 8), price('hotels', 'b', 0), price('shops', 'a', 9)];

  it('finds the price of a product on a list', () => {
    expect(listPrice(prices, 'hotels', 'a')).toBe(8);
    expect(listPrice(prices, 'hotels', 'b')).toBe(0);
    expect(listPrice(prices, 'hotels', 'c')).toBeNull();
    expect(listPrice(prices, null, 'a')).toBeNull();
    expect(listPrice([deleteRecord(prices[0], actor, t1)], 'hotels', 'a')).toBeNull();
  });

  it('charges the list price first, then the normal price, then zero', () => {
    const onList = client({ priceList: 'hotels' });
    expect(unitPrice(prices, onList, product('a', 10))).toBe(8);
    expect(unitPrice(prices, onList, product('b', 10))).toBe(0);
    expect(unitPrice(prices, onList, product('c', 10))).toBe(10);
    expect(unitPrice(prices, client({}), product('a', 10))).toBe(10);
    expect(unitPrice(prices, null, product('a', null))).toBe(0);
  });

  it('allows one price per product on each list', () => {
    const stored = prices.map((record) => ({ record, revision: 'r' }));
    const again = { priceList: 'hotels', product: 'a', price: 7 };
    expect(priceProblem(again, stored, null)).toMatch(/already has a price/);
    expect(priceProblem(again, stored, prices[0].id)).toBeNull();
    expect(priceProblem({ ...again, product: 'c' }, stored, null)).toBeNull();
    const removed = [{ record: deleteRecord(prices[0], actor, t1), revision: 'r' }];
    expect(priceProblem(again, removed, null)).toBeNull();
  });
});

describe('links to a department that cannot be opened', () => {
  it('turns the field into plain text so an ID can be typed', () => {
    const def = withoutLinks(PRICES_DEF, ['product']);
    expect(def.fields.find((field) => field.key === 'product')?.type).toBe('text');
    expect(def.fields.find((field) => field.key === 'priceList')?.type).toBe('choice');
    expect(validateData(def, { priceList: 'x', product: 'a1', price: 1 })).not.toHaveProperty(
      'product',
    );
  });
});
