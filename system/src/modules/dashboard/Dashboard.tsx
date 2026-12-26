import type { ReactNode } from 'react';
import type { Session } from '../../core/session';
import type { StoredRecord } from '../../core/types';
import { Loading } from '../../ui/States';
import { useLists } from '../../ui/useLists';
import { batchLevels, stockLevels } from '../inventory/stock';
import { formatMoney, invoiceBalance, owedByCurrency } from '../invoices/balance';
import { monthToDate, salesReport } from '../reports/salesReport';

const STOCK_LISTS = ['products', 'movements'];
const SALES_LISTS = ['sales', 'payments', 'returns'];
const INVOICE_LISTS = ['invoices'];
const NO_LISTS: string[] = [];

function recordsOf(lists: Record<string, StoredRecord[]>, name: string) {
  return (lists[name] ?? []).map((stored) => stored.record);
}

interface CardProps {
  title: string;
  status: 'loading' | 'ready' | 'error';
  error: string | null;
  href: string;
  linkText: string;
  children: ReactNode;
}

function Card({ title, status, error, href, linkText, children }: CardProps) {
  return (
    <article className="card gateway">
      <p className="eyebrow">Today</p>
      <h2>{title}</h2>
      {status === 'loading' && <Loading label="Counting…" />}
      {status === 'error' && <p className="field-error">{error}</p>}
      {status === 'ready' && children}
      <a className="link" href={href}>
        {linkText} <span aria-hidden="true">→</span>
      </a>
    </article>
  );
}

function StockCard({ session }: { session: Session }) {
  const { status, lists, error } = useLists(session.storeFor('inventory'), STOCK_LISTS);
  const products = recordsOf(lists, 'products');
  const movements = recordsOf(lists, 'movements');
  const levels = stockLevels(products, movements);
  const attention = levels.filter((level) => level.status !== 'ok').length;
  const today = new Date().toISOString().slice(0, 10);
  const expiring = batchLevels(products, movements, today).filter(
    (batch) => batch.status === 'soon' || batch.status === 'expired',
  ).length;
  return (
    <Card title="Stock" status={status} error={error} href="#/inventory" linkText="Open stock">
      {levels.length === 0 ? (
        <p>No products yet.</p>
      ) : (
        <p>
          Products needing attention: <strong>{attention}</strong> of {levels.length}. Batches
          expired or expiring within 60 days: <strong>{expiring}</strong>.
        </p>
      )}
    </Card>
  );
}

function SalesCard({ session }: { session: Session }) {
  const { status, lists, error } = useLists(session.storeFor('sales'), SALES_LISTS);
  const today = new Date().toISOString().slice(0, 10);
  const filter = { ...monthToDate(today), groupBy: 'month' as const };
  const rows = salesReport(recordsOf(lists, 'sales'), filter);
  const count = rows.reduce((sum, row) => sum + row.sales, 0);
  return (
    <Card
      title="Sales this month"
      status={status}
      error={error}
      href="#/reports"
      linkText="Open reports"
    >
      {rows.length === 0 ? (
        <p>No sales yet this month.</p>
      ) : (
        <p>
          <strong>{rows.map((row) => formatMoney(row.amount, row.currency)).join(' + ')}</strong> in{' '}
          {count} {count === 1 ? 'sale' : 'sales'}.
        </p>
      )}
    </Card>
  );
}

function OwedCard({ session, withPayments }: { session: Session; withPayments: boolean }) {
  const invoices = useLists(session.storeFor('invoices'), INVOICE_LISTS);
  const money = useLists(session.storeFor('sales'), withPayments ? SALES_LISTS : NO_LISTS);
  const payments = recordsOf(money.lists, 'payments');
  const returns = recordsOf(money.lists, 'returns');
  const balances = recordsOf(invoices.lists, 'invoices')
    .filter((invoice) => !invoice.deletedAt)
    .map((invoice) => ({
      currency: String(invoice.data.currency ?? ''),
      balance: invoiceBalance(invoice, payments, returns).balance,
    }));
  const owed = owedByCurrency(balances);
  const open = balances.filter((row) => row.balance > 0).length;
  const status = invoices.status === 'ready' ? money.status : invoices.status;
  return (
    <Card
      title="Money owed to you"
      status={status}
      error={invoices.error ?? money.error}
      href="#/invoices"
      linkText="Open invoices"
    >
      <p>
        <strong>{owed.length ? owed.join(' + ') : 'Nothing'}</strong>
        {open > 0 && ` on ${open} ${open === 1 ? 'invoice' : 'invoices'}`}.
        {!withPayments && ' Payments are not counted, because you cannot open Sales.'}
      </p>
    </Card>
  );
}

/** The figures that matter today, for the departments this person can open. */
export function Dashboard({ session }: { session: Session }) {
  const open = (moduleId: string) => (session.access[moduleId] ?? 'none') !== 'none';
  if (!open('inventory') && !open('sales') && !open('invoices')) return null;
  return (
    <section className="grid" aria-label="Today at a glance">
      {open('inventory') && <StockCard session={session} />}
      {open('sales') && <SalesCard session={session} />}
      {open('invoices') && <OwedCard session={session} withPayments={open('sales')} />}
    </section>
  );
}
