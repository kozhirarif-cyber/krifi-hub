import type { RecordData, RecordEnvelope } from '../../core/types';

/** What is still owed on an invoice, worked out from payments and returns. */

export type PaymentStatus = 'paid' | 'part-paid' | 'unpaid' | 'overpaid' | 'cancelled';

export interface Balance {
  total: number;
  paid: number;
  /** The value of goods the client returned. */
  credited: number;
  balance: number;
  status: PaymentStatus;
}

function amountOf(value: RecordData[string] | undefined): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

function round(value: number): number {
  return Math.round(value * 100) / 100;
}

function sumFor(records: RecordEnvelope[], invoiceId: string): number {
  return round(
    records
      .filter((record) => !record.deletedAt && record.data.invoice === invoiceId)
      .reduce((sum, record) => sum + amountOf(record.data.amount), 0),
  );
}

export function invoiceBalance(
  invoice: RecordEnvelope,
  payments: RecordEnvelope[],
  returns: RecordEnvelope[],
): Balance {
  const total = amountOf(invoice.data.total);
  const paid = sumFor(payments, invoice.id);
  const credited = sumFor(returns, invoice.id);
  if (invoice.data.status === 'cancelled') {
    return { total, paid, credited, balance: 0, status: 'cancelled' };
  }
  const balance = round(total - paid - credited);
  let status: PaymentStatus = 'part-paid';
  if (balance < 0) status = 'overpaid';
  else if (balance === 0) status = 'paid';
  else if (paid + credited === 0) status = 'unpaid';
  return { total, paid, credited, balance, status };
}

/** Writes an amount with its currency code, such as "USD 1,250.00". */
export function formatMoney(amount: number, currency: string): string {
  try {
    const options = { style: 'currency', currency, currencyDisplay: 'code' } as const;
    return new Intl.NumberFormat('en', options).format(amount).replace(/\u00a0/g, ' ');
  } catch {
    return `${currency} ${amount.toFixed(2)}`.trim();
  }
}

/** Adds up what is still owed, per currency, since currencies cannot be mixed. */
export function owedByCurrency(rows: { currency: string; balance: number }[]): string[] {
  const sums = new Map<string, number>();
  for (const row of rows) {
    if (row.balance > 0) sums.set(row.currency, round((sums.get(row.currency) ?? 0) + row.balance));
  }
  return [...sums.entries()].sort().map(([currency, amount]) => formatMoney(amount, currency));
}
