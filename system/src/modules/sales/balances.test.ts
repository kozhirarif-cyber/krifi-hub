import { describe, expect, it } from 'vitest';
import { createRequest } from '../../core/actions';
import { createMemoryStorage } from '../../core/storageMemory';
import { actor, t0, t1 } from '../../core/testHelpers';
import type { RecordStore } from '../../core/types';
import { onHand } from '../inventory/stock';
import { formatMoney, invoiceBalance, owedByCurrency } from '../invoices/balance';
import { INVOICES_DEF } from '../invoices/defs';
import { layoutOptions } from '../invoices/InvoiceDocument';
import { PAYMENTS_DEF, RETURNS_DEF } from './defs';
import { restockReturn } from './restock';

async function movements(store: RecordStore) {
  return (await store.list('movements')).map((stored) => stored.record);
}

describe('returns and balances', () => {
  const returned = (restock: string) =>
    createRequest(
      RETURNS_DEF,
      {
        date: '2026-12-22',
        invoice: 'inv-0001',
        product: 'a',
        quantity: 1,
        amount: 19.99,
        restock,
      },
      actor,
      t0,
    ).record;

  it('puts sellable returns back into stock, once', async () => {
    const inventory = createMemoryStorage(actor);
    const record = returned('yes');
    expect(await restockReturn(inventory, record, actor, t1)).toBeNull();
    expect(await restockReturn(inventory, record, actor, t1)).toBeNull();
    expect(onHand(await movements(inventory), 'a')).toBe(1);
    expect(await restockReturn(inventory, returned('no'), actor, t1)).toBeNull();
    expect(await movements(inventory)).toHaveLength(1);
    expect(await restockReturn(null, record, actor, t1)).toMatch(/cannot edit Inventory/);
  });

  it('works out what is still owed', () => {
    const invoice = createRequest(
      INVOICES_DEF,
      { number: 'INV-0001', date: '2026-12-20', total: 100, status: 'issued' },
      actor,
      t0,
    ).record;
    const pay = (amount: number, invoiceId = 'inv-0001') =>
      createRequest(PAYMENTS_DEF, { date: '2026-12-21', invoice: invoiceId, amount }, actor, t0)
        .record;
    const credit = { ...returned('no'), data: { ...returned('no').data, amount: 20 } };
    expect(invoiceBalance(invoice, [], [])).toMatchObject({ balance: 100, status: 'unpaid' });
    expect(invoiceBalance(invoice, [pay(30), pay(5, 'other')], [credit])).toEqual({
      total: 100,
      paid: 30,
      credited: 20,
      balance: 50,
      status: 'part-paid',
    });
    expect(invoiceBalance(invoice, [pay(80)], [credit]).status).toBe('paid');
    expect(invoiceBalance(invoice, [pay(90)], [credit])).toMatchObject({
      balance: -10,
      status: 'overpaid',
    });
    const cancelled = { ...invoice, data: { ...invoice.data, status: 'cancelled' } };
    expect(invoiceBalance(cancelled, [], [])).toMatchObject({ balance: 0, status: 'cancelled' });
  });

  it('writes money with its currency code', () => {
    expect(formatMoney(1250, 'USD')).toBe('USD 1,250.00');
    expect(formatMoney(5, '')).toBe('5.00');
  });

  it('adds up what is owed per currency and ignores settled invoices', () => {
    const rows = [
      { currency: 'USD', balance: 10.1 },
      { currency: 'USD', balance: 20.2 },
      { currency: 'EUR', balance: 5 },
      { currency: 'USD', balance: -50 },
      { currency: 'EUR', balance: 0 },
    ];
    expect(owedByCurrency(rows)).toEqual(['EUR 5.00', 'USD 30.30']);
    expect(owedByCurrency([])).toEqual([]);
  });

  it('fills in the layout defaults and refuses an unknown paper size', () => {
    expect(layoutOptions(null)).toEqual({
      template: 'classic',
      paper: 'A4',
      title: 'Invoice',
      showProductId: false,
      showUnit: true,
      showSignatures: false,
      footer: '',
    });
    const chosen = layoutOptions({ template: 'modern', paper: 'A5; }', showProductId: 'yes' });
    expect(chosen).toMatchObject({ template: 'modern', paper: 'A4', showProductId: true });
    expect(layoutOptions({ paper: 'A5', title: 'Tax invoice' })).toMatchObject({
      paper: 'A5',
      title: 'Tax invoice',
    });
  });
});
