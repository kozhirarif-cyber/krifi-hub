import { useState } from 'react';
import { canEdit } from '../../core/auth';
import type { Session } from '../../core/session';
import type { RecordEnvelope } from '../../core/types';
import { ExchangePanel } from '../../ui/ExchangePanel';
import { LogPanel } from '../../ui/LogPanel';
import { Empty, ErrorState, Loading } from '../../ui/States';
import { useCollection } from '../../ui/useCollection';
import { useLists } from '../../ui/useLists';
import { formatMoney, invoiceBalance, owedByCurrency } from './balance';
import type { Balance, PaymentStatus } from './balance';
import { INVOICES_DEF } from './defs';

const MODULE_ID = 'invoices';
const MONEY_LISTS = ['payments', 'returns'];
const NO_LISTS: string[] = [];

const STATUS_TEXT: Record<PaymentStatus, string> = {
  paid: 'Paid',
  'part-paid': 'Part paid',
  unpaid: 'Not paid',
  overpaid: 'Overpaid',
  cancelled: 'Cancelled',
};

interface Row {
  invoice: RecordEnvelope;
  currency: string;
  balance: Balance;
}

function InvoiceRow({ row, showMoney }: { row: Row; showMoney: boolean }) {
  const { invoice, currency, balance } = row;
  const money = (amount: number) => formatMoney(amount, currency);
  return (
    <tr className={balance.status === 'cancelled' ? 'row-deleted' : undefined}>
      <th scope="row">
        <a className="link" href={`#/invoices/view/${invoice.id}`}>
          {String(invoice.data.number ?? invoice.id)}
        </a>
      </th>
      <td>{String(invoice.data.date ?? '')}</td>
      <td>{String(invoice.data.clientName ?? '')}</td>
      <td className="amount">{money(balance.total)}</td>
      {showMoney && (
        <>
          <td className="amount">{money(balance.paid + balance.credited)}</td>
          <td className="amount">{money(balance.balance)}</td>
          <td>
            <span className={balance.status === 'paid' ? 'badge badge-edit' : 'badge badge-warn'}>
              {STATUS_TEXT[balance.status]}
            </span>
          </td>
        </>
      )}
    </tr>
  );
}

function InvoicesTable({ rows, showMoney }: { rows: Row[]; showMoney: boolean }) {
  return (
    <div className="table-wrap" tabIndex={0} role="region" aria-label="Invoices table">
      <table>
        <thead>
          <tr>
            <th scope="col">Number</th>
            <th scope="col">Date</th>
            <th scope="col">Client</th>
            <th scope="col">Total</th>
            {showMoney && (
              <>
                <th scope="col">Paid or credited</th>
                <th scope="col">Still owed</th>
                <th scope="col">Status</th>
              </>
            )}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <InvoiceRow key={row.invoice.id} row={row} showMoney={showMoney} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

function InvoicesList({ rows, showMoney }: { rows: Row[]; showMoney: boolean }) {
  const [owedOnly, setOwedOnly] = useState(false);
  const shown = owedOnly ? rows.filter((row) => row.balance.balance > 0) : rows;
  const owed = owedByCurrency(
    rows.map((r) => ({ currency: r.currency, balance: r.balance.balance })),
  );
  if (rows.length === 0) {
    return <Empty>No invoices yet. An invoice is made when a sale is saved in Sales.</Empty>;
  }
  return (
    <>
      {showMoney ? (
        <>
          <p role="status">
            Still owed: <strong>{owed.length ? owed.join(' + ') : 'nothing'}</strong>.
          </p>
          <label className="check">
            <input
              type="checkbox"
              checked={owedOnly}
              onChange={(event) => setOwedOnly(event.target.checked)}
            />
            Only invoices with money owed
          </label>
        </>
      ) : (
        <p className="hint">You cannot open Sales, so payments and balances are not shown.</p>
      )}
      {shown.length === 0 ? (
        <Empty>Every invoice is settled.</Empty>
      ) : (
        <InvoicesTable rows={shown} showMoney={showMoney} />
      )}
    </>
  );
}

/** Every invoice with what is still owed. Open one to print it. */
export function InvoicesTab({ session }: { session: Session }) {
  const editable = canEdit(session.access[MODULE_ID] ?? 'none');
  const state = useCollection(session.storeFor(MODULE_ID), INVOICES_DEF, session.actor);
  const showMoney = (session.access.sales ?? 'none') !== 'none';
  const money = useLists(session.storeFor('sales'), showMoney ? MONEY_LISTS : NO_LISTS);
  const records = (name: string) => (money.lists[name] ?? []).map((stored) => stored.record);
  const rows: Row[] = state.records
    .filter((stored) => !stored.record.deletedAt)
    .map(({ record }) => ({
      invoice: record,
      currency: String(record.data.currency ?? ''),
      balance: invoiceBalance(record, records('payments'), records('returns')),
    }));

  if (state.status === 'loading' || money.status === 'loading') {
    return <Loading label="Loading invoices…" />;
  }
  const error = state.error ?? money.error;
  if (error) {
    const retry = () => void Promise.all([state.reload(), money.reload()]);
    return <ErrorState message={error} onRetry={retry} />;
  }
  return (
    <section aria-labelledby="invoices-title" className="manager">
      <h2 id="invoices-title">Invoices</h2>
      <p className="hint">
        Invoices are made by sales and cannot be edited. Open one to print it or save it as a PDF.
        Record payments and returns in Sales.
      </p>
      <InvoicesList rows={rows} showMoney={showMoney} />
      <LogPanel log={state.log} />
      <ExchangePanel
        moduleId={MODULE_ID}
        def={INVOICES_DEF}
        records={state.records}
        actor={session.actor}
        canEdit={editable}
        busy={state.busy}
        onApply={state.applyImport}
      />
    </section>
  );
}
