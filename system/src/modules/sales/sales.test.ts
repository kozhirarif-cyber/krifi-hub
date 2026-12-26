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
import { lineTotal, parseLines, saleProblems, serializeLines, totals } from './lines';
import type { SaleDraft, SaleLine } from './lines';
import {
  cancelSale,
  completeSale,
  movementRequests,
  nextInvoiceNumber,
  NO_PARTY,
  restockReturn,
  saleRequest,
} from './posting';
import type { SaleContext } from './posting';

const lines: SaleLine[] = [
  { product: 'a', name: 'Alpha', unit: 'Case', quantity: 3, unitPrice: 19.99 },
  { product: 'b', name: 'Beta', unit: 'Box', quantity: 2, unitPrice: 0.335 },
];

const draft: SaleDraft = {
  date: '2026-12-20',
  client: 'C-1',
  lines,
  discount: 10,
  taxRate: 5,
  currency: 'USD',
  note: '',
};

describe('sale sums', () => {
  it('rounds each line and applies discount before tax', () => {
    expect(lineTotal(lines[0])).toBe(59.97);
    expect(lineTotal(lines[1])).toBe(0.67);
    expect(totals(lines, 10, 5)).toEqual({
      subtotal: 60.64,
      discount: 10,
      tax: 2.53,
      total: 53.17,
    });
  });

  it('never discounts more than the subtotal or below zero', () => {
    expect(totals(lines, 999, 0)).toEqual({ subtotal: 60.64, discount: 60.64, tax: 0, total: 0 });
    expect(totals(lines, -5, 0).discount).toBe(0);
    expect(totals([], 0, 10)).toEqual({ subtotal: 0, discount: 0, tax: 0, total: 0 });
  });

  it('keeps lines as text and ignores damaged text', () => {
    expect(parseLines(serializeLines(lines))).toEqual(lines);
    expect(parseLines('not json')).toEqual([]);
    expect(parseLines('[{"product":"a"}]')).toEqual([]);
    expect(parseLines(null)).toEqual([]);
  });
});

describe('sale checks', () => {
  const plenty = () => 100;

  it('accepts a complete sale', () => {
    expect(saleProblems(draft, plenty)).toEqual([]);
    expect(saleProblems(draft, () => null)).toEqual([]);
  });

  it('lists everything that is missing', () => {
    const empty = { ...draft, date: '', client: '', lines: [] };
    expect(saleProblems(empty, plenty)).toEqual([
      'Choose the date of the sale.',
      'Choose a client.',
      'Add at least one product.',
    ]);
  });

  it('refuses bad lines, repeats, too little stock and bad sums', () => {
    const bad = [
      { ...lines[0], quantity: 0 },
      { ...lines[0], unitPrice: -1 },
      { ...lines[1], product: '' },
    ];
    const problems = saleProblems({ ...draft, lines: bad, discount: 9999, taxRate: 101 }, plenty);
    expect(problems).toContain('Alpha: the quantity must be more than zero.');
    expect(problems).toContain('Alpha appears twice. Put it on one line.');
    expect(problems).toContain('Alpha: the price cannot be below zero.');
    expect(problems).toContain('Line 3: choose a product.');
    expect(problems).toContain('The tax rate must be between 0 and 100.');
    expect(saleProblems(draft, () => 2)).toEqual(['Alpha: only 2 Case in stock.']);
    expect(saleProblems({ ...draft, discount: 61 }, plenty)).toEqual([
      'The discount is larger than the subtotal.',
    ]);
  });
});

describe('invoice numbers', () => {
  it('continues after the highest number with the same prefix', () => {
    expect(nextInvoiceNumber([], 'INV')).toBe('INV-0001');
    expect(nextInvoiceNumber(['inv-0001', 'inv-0009', 'old-0050'], 'inv')).toBe('INV-0010');
    expect(nextInvoiceNumber(['inv-12345'], 'INV')).toBe('INV-12346');
    expect(nextInvoiceNumber([], ' k/f ')).toBe('KF-0001');
    expect(nextInvoiceNumber([], '')).toBe('INV-0001');
  });
});

function setup(access: { inventory?: boolean; invoices?: boolean } = {}) {
  const sales = createMemoryStorage(actor);
  const inventory = createMemoryStorage(actor);
  const invoices = createMemoryStorage(actor);
  const context: SaleContext = {
    stores: {
      sales,
      inventory: access.inventory === false ? null : inventory,
      invoices: access.invoices === false ? null : invoices,
    },
    actor,
    seller: { ...NO_PARTY, name: 'Sample Seller' },
    client: { ...NO_PARTY, id: 'C-1', name: 'Sample Client', address: 'Sample Street 1' },
    invoicePrefix: 'INV',
  };
  return { sales, inventory, invoices, context };
}

async function movements(store: RecordStore) {
  return (await store.list('movements')).map((stored) => stored.record);
}

describe('completing a sale', () => {
  it('reduces stock, makes the invoice and records both on the sale', async () => {
    const { sales, inventory, invoices, context } = setup();
    const stored = await sales.save(saleRequest(draft, 'Sample Client', actor, t0));
    const { sale, problems } = await completeSale(context, stored, t1);
    expect(problems).toEqual([]);
    expect(sale.record.data).toMatchObject({
      stockPosted: 'yes',
      invoice: 'INV-0001',
      total: 53.17,
    });
    expect(onHand(await movements(inventory), 'a')).toBe(-3);
    const [invoice] = await invoices.list(INVOICES_DEF.name);
    expect(invoice.record.id).toBe('inv-0001');
    expect(invoice.record.data).toMatchObject({
      sale: stored.record.id,
      clientName: 'Sample Client',
      clientAddress: 'Sample Street 1',
      sellerName: 'Sample Seller',
      total: 53.17,
      status: 'issued',
    });
    expect(parseLines(invoice.record.data.lines)).toEqual(lines);
  });

  it('can be repeated without doing anything twice', async () => {
    const { sales, inventory, invoices, context } = setup();
    const stored = await sales.save(saleRequest(draft, 'Sample Client', actor, t0));
    const first = await completeSale(context, stored, t1);
    const again = await completeSale(context, first.sale, t1);
    const stale = await completeSale(context, { ...first.sale, record: stored.record }, t1);
    expect(again.sale).toEqual(first.sale);
    expect(stale.sale.record.data.invoice).toBe('INV-0001');
    expect(await movements(inventory)).toHaveLength(2);
    expect(await invoices.list(INVOICES_DEF.name)).toHaveLength(1);
  });

  it('numbers the next sale after the last invoice', async () => {
    const { sales, context } = setup();
    const one = await sales.save(saleRequest(draft, 'Sample Client', actor, t0));
    const two = await sales.save(saleRequest(draft, 'Sample Client', actor, t1));
    await completeSale(context, one, t1);
    expect((await completeSale(context, two, t1)).sale.record.data.invoice).toBe('INV-0002');
  });

  it('says what is left when a department cannot be edited, and finishes later', async () => {
    const limited = setup({ inventory: false, invoices: false });
    const stored = await limited.sales.save(saleRequest(draft, 'Sample Client', actor, t0));
    const partial = await completeSale(limited.context, stored, t1);
    expect(partial.problems).toEqual([
      'Stock was not reduced: you cannot edit Inventory.',
      'No invoice was made: you cannot edit Invoices.',
    ]);
    expect(partial.sale.record.data).toMatchObject({ stockPosted: 'no', invoice: null });
    const full: SaleContext = {
      ...limited.context,
      stores: { sales: limited.sales, inventory: limited.inventory, invoices: limited.invoices },
    };
    const done = await completeSale(full, partial.sale, t1);
    expect(done.problems).toEqual([]);
    expect(done.sale.record.data).toMatchObject({ stockPosted: 'yes', invoice: 'INV-0001' });
  });
});

describe('cancelling a sale', () => {
  it('puts the stock back, cancels the invoice and marks the sale', async () => {
    const { sales, inventory, invoices, context } = setup();
    const stored = await sales.save(saleRequest(draft, 'Sample Client', actor, t0));
    const { sale } = await completeSale(context, stored, t1);
    const cancelled = await cancelSale(context, sale, t1);
    expect(cancelled.problems).toEqual([]);
    expect(cancelled.sale.record.data.status).toBe('cancelled');
    expect(onHand(await movements(inventory), 'a')).toBe(0);
    expect(onHand(await movements(inventory), 'b')).toBe(0);
    const [invoice] = await invoices.list(INVOICES_DEF.name);
    expect(invoice.record.data.status).toBe('cancelled');
    expect(await cancelSale(context, cancelled.sale, t1)).toEqual({
      sale: cancelled.sale,
      problems: [],
    });
    expect(await movements(inventory)).toHaveLength(4);
  });

  it('leaves the sale open when stock cannot be put back', async () => {
    const { sales, context } = setup();
    const stored = await sales.save(saleRequest(draft, 'Sample Client', actor, t0));
    const { sale } = await completeSale(context, stored, t1);
    const blocked = { ...context, stores: { ...context.stores, inventory: null } };
    const result = await cancelSale(blocked, sale, t1);
    expect(result.problems).toEqual(['Stock was not put back: you cannot edit Inventory.']);
    expect(result.sale.record.data.status).toBe('open');
  });

  it('names reversing movements after the sale', () => {
    const sale = saleRequest(draft, 'Sample Client', actor, t0).record;
    const back = movementRequests(sale, actor, t1, true);
    expect(back.map((r) => r.record.id)).toEqual([`${sale.id}-1-R`, `${sale.id}-2-R`]);
    expect(back[0].record.data).toMatchObject({ type: 'in', quantity: 3, date: '2026-12-25' });
  });
});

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
