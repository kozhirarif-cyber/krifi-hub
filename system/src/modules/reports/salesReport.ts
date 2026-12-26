import { toCsv } from '../../core/csv';
import type { RecordEnvelope } from '../../core/types';
import { lineTotal, parseLines, round2 } from '../sales/lines';

/** Sales added up by client, by product or by month. Cancelled sales are left out. */

export type GroupBy = 'client' | 'product' | 'month';

export interface ReportFilter {
  /** Dates like 2026-12-31. An empty date means "no limit". */
  from: string;
  to: string;
  groupBy: GroupBy;
}

export interface ReportRow {
  key: string;
  label: string;
  currency: string;
  /** How many sales the row is made of. */
  sales: number;
  quantity: number;
  /**
   * By client and by month: the sale totals, after discount and tax.
   * By product: the line values, before discount and tax.
   */
  amount: number;
}

function inRange(sale: RecordEnvelope, filter: ReportFilter): boolean {
  const date = String(sale.data.date ?? '');
  if (sale.deletedAt || sale.data.status === 'cancelled') return false;
  return (!filter.from || date >= filter.from) && (!filter.to || date <= filter.to);
}

interface Part {
  key: string;
  label: string;
  quantity: number;
  amount: number;
}

/** The pieces one sale adds to the report: one per line by product, otherwise one. */
function partsOf(sale: RecordEnvelope, groupBy: GroupBy): Part[] {
  const lines = parseLines(sale.data.lines);
  if (groupBy === 'product') {
    return lines.map((line) => ({
      key: line.product,
      label: line.name,
      quantity: line.quantity,
      amount: lineTotal(line),
    }));
  }
  const quantity = lines.reduce((sum, line) => sum + line.quantity, 0);
  const amount = Number(sale.data.total ?? 0);
  if (groupBy === 'month') {
    const month = String(sale.data.date ?? '').slice(0, 7);
    return [{ key: month, label: month, quantity, amount }];
  }
  const label = String(sale.data.clientName ?? sale.data.client ?? '');
  return [{ key: String(sale.data.client ?? ''), label, quantity, amount }];
}

export function salesReport(sales: RecordEnvelope[], filter: ReportFilter): ReportRow[] {
  const rows = new Map<string, ReportRow>();
  for (const sale of sales.filter((item) => inRange(item, filter))) {
    const currency = String(sale.data.currency ?? '');
    for (const part of partsOf(sale, filter.groupBy)) {
      const id = `${part.key}|${currency}`;
      const row = rows.get(id) ?? { ...part, currency, sales: 0, quantity: 0, amount: 0 };
      row.sales += 1;
      row.quantity = round2(row.quantity + part.quantity);
      row.amount = round2(row.amount + part.amount);
      rows.set(id, row);
    }
  }
  const byMonth = (a: ReportRow, b: ReportRow) => b.key.localeCompare(a.key);
  const byAmount = (a: ReportRow, b: ReportRow) => b.amount - a.amount;
  return [...rows.values()].sort(filter.groupBy === 'month' ? byMonth : byAmount);
}

/** The first day of the month of `today` up to `today`, for "this month" figures. */
export function monthToDate(today: string): Pick<ReportFilter, 'from' | 'to'> {
  return { from: `${today.slice(0, 7)}-01`, to: today };
}

export function reportToCsv(rows: ReportRow[]): string {
  const columns = ['label', 'currency', 'sales', 'quantity', 'amount'];
  return toCsv(
    columns,
    rows.map((row) => ({ ...row })),
  );
}
