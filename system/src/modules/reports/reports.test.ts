import { describe, expect, it } from 'vitest';
import {
  applyRestore,
  departmentExport,
  planRestore,
  readDepartment,
  restoreTotals,
} from '../../core/backup';
import { parseExport } from '../../core/exchange';
import { openDemoSession } from '../../core/session';
import { createMemoryStorage } from '../../core/storageMemory';
import { actor, t0, t1 } from '../../core/testHelpers';
import { seedDemo } from '../demo/seed';
import { batchLevels, stockLevels } from '../inventory/stock';
import { invoiceBalance } from '../invoices/balance';
import { MODULES } from '../registry';
import { monthToDate, reportToCsv, salesReport } from './salesReport';

const today = new Date('2026-12-26T12:00:00.000Z');

async function demo() {
  const session = openDemoSession(MODULES);
  await seedDemo(session, today);
  const records = async (moduleId: string, name: string) =>
    (await session.storeFor(moduleId).list(name)).map((stored) => stored.record);
  return { session, records };
}

describe('practice data', () => {
  it('builds a small company through the real sale steps', async () => {
    const { records } = await demo();
    const products = await records('inventory', 'products');
    const movements = await records('inventory', 'movements');
    const levels = stockLevels(products, movements);
    expect(levels.map((l) => [l.code, l.onHand, l.status])).toEqual([
      ['S03', 4, 'low'],
      ['S01', 8, 'low'],
      ['S02', 6, 'low'],
      ['S04', 30, 'ok'],
    ]);
    const soon = batchLevels(products, movements, '2026-12-26').filter((b) => b.status === 'soon');
    expect(soon.map((b) => b.batch)).toEqual(['B-102']);
    const invoices = await records('invoices', 'invoices');
    expect(invoices.map((i) => [i.id, i.data.total]).sort()).toEqual([
      ['inv-0001', 483],
      ['inv-0002', 171.15],
    ]);
    const payments = await records('sales', 'payments');
    const first = invoices.find((i) => i.id === 'inv-0001')!;
    expect(invoiceBalance(first, payments, [])).toMatchObject({
      balance: 183,
      status: 'part-paid',
    });
  });
});

describe('sales report', () => {
  it('adds sales up by client, by product and by month', async () => {
    const { records } = await demo();
    const sales = await records('sales', 'sales');
    const all = { from: '', to: '' };
    expect(
      salesReport(sales, { ...all, groupBy: 'client' }).map((r) => [
        r.label,
        r.sales,
        r.quantity,
        r.amount,
      ]),
    ).toEqual([
      ['Sample Grand Hotel', 1, 54, 483],
      ['Sample Corner Café', 1, 18, 171.15],
    ]);
    const byProduct = salesReport(sales, { ...all, groupBy: 'product' });
    expect(byProduct.map((r) => [r.key, r.quantity, r.amount])).toEqual([
      ['s01', 52, 416],
      ['s02', 8, 128],
      ['s03', 2, 44],
      ['s04', 10, 35],
    ]);
    expect(salesReport(sales, { ...all, groupBy: 'month' })).toEqual([
      { key: '2026-12', label: '2026-12', currency: 'USD', sales: 2, quantity: 72, amount: 654.15 },
    ]);
  });

  it('respects the dates and leaves cancelled sales out', async () => {
    const { records } = await demo();
    const sales = await records('sales', 'sales');
    const lastDay = salesReport(sales, { from: '2026-12-25', to: '2026-12-25', groupBy: 'client' });
    expect(lastDay.map((r) => r.label)).toEqual(['Sample Corner Café']);
    const cancelled = sales.map((s) => ({ ...s, data: { ...s.data, status: 'cancelled' } }));
    expect(salesReport(cancelled, { from: '', to: '', groupBy: 'month' })).toEqual([]);
    expect(monthToDate('2026-12-26')).toEqual({ from: '2026-12-01', to: '2026-12-26' });
    const csv = reportToCsv(lastDay).trim().split('\r\n');
    expect(csv).toEqual([
      'label,currency,sales,quantity,amount',
      'Sample Corner Café,USD,1,18,171.15',
    ]);
  });
});

describe('department backup', () => {
  it('restores a whole department into an empty one, and then has nothing left to do', async () => {
    const { session } = await demo();
    const source = session.storeFor('inventory');
    const names = MODULES.find((m) => m.id === 'inventory')!.collections;
    const lists = await readDepartment(source, names);
    const file = parseExport(JSON.stringify(departmentExport('inventory', lists, actor, t0)));
    expect(Object.keys(file.collections)).toEqual(names);

    const target = createMemoryStorage(actor);
    const steps = planRestore('inventory', await readDepartment(target, names), file, actor, t1);
    const movements = lists.movements.length;
    expect(restoreTotals(steps)).toEqual({ add: 1 + 4 + movements, update: 0, unchanged: 0 });
    expect(await applyRestore(target, steps)).toEqual({
      saved: 5 + movements,
      total: 5 + movements,
      error: null,
    });
    expect((await target.list('products')).map((s) => s.record)).toEqual(
      expect.arrayContaining(lists.products.map((s) => s.record)),
    );

    const again = planRestore('inventory', await readDepartment(target, names), file, actor, t1);
    expect(restoreTotals(again)).toEqual({ add: 0, update: 0, unchanged: 5 + movements });
  });

  it('refuses a backup of another department and reports a failed save', async () => {
    const { session } = await demo();
    const lists = await readDepartment(session.storeFor('sales'), ['sales']);
    const file = departmentExport('sales', lists, actor, t0);
    expect(() => planRestore('inventory', {}, file, actor, t1)).toThrow(/belongs to the “sales”/);

    const steps = planRestore('sales', {}, file, actor, t1);
    const target = session.storeFor('sales');
    const result = await applyRestore(target, steps);
    expect(result).toMatchObject({ saved: 0, total: 2 });
    expect(result.error).toMatch(/changed by someone else/);
  });
});
