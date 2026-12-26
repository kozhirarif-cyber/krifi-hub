import { useState } from 'react';
import { canEdit } from '../../core/auth';
import type { Session } from '../../core/session';
import type { StoredRecord } from '../../core/types';
import { ExchangePanel } from '../../ui/ExchangePanel';
import { LogPanel } from '../../ui/LogPanel';
import { Empty, ErrorState, Loading, Notice } from '../../ui/States';
import { useCollection } from '../../ui/useCollection';
import type { CollectionState } from '../../ui/useCollection';
import { formatMoney } from '../invoices/balance';
import { SALES_DEF } from './defs';
import type { SaleDraft } from './lines';
import { cancelSale, completeSale, saleRequest } from './posting';
import type { SaleOutcome } from './posting';
import { SaleForm } from './SaleForm';
import { saleContext, useSaleData } from './useSaleData';

const MODULE_ID = 'sales';

interface Result {
  ok: boolean;
  messages: string[];
}

function isComplete(stored: StoredRecord): boolean {
  const { data } = stored.record;
  return data.status === 'cancelled' || (data.stockPosted === 'yes' && Boolean(data.invoice));
}

interface RowProps {
  stored: StoredRecord;
  editable: boolean;
  busy: boolean;
  onFinish(stored: StoredRecord): void;
  onCancel(stored: StoredRecord): void;
}

function SaleActions({ stored, busy, onFinish, onCancel }: RowProps) {
  const [confirming, setConfirming] = useState(false);
  if (stored.record.data.status === 'cancelled') return null;
  if (confirming) {
    return (
      <span role="alertdialog" aria-label="Cancel this sale?">
        <button
          type="button"
          className="button button-small button-danger"
          disabled={busy}
          onClick={() => onCancel(stored)}
        >
          Yes, cancel the sale
        </button>
        <button type="button" className="button button-small" onClick={() => setConfirming(false)}>
          Keep it
        </button>
      </span>
    );
  }
  return (
    <>
      {!isComplete(stored) && (
        <button
          type="button"
          className="button button-small"
          disabled={busy}
          onClick={() => onFinish(stored)}
        >
          Finish
        </button>
      )}
      <button
        type="button"
        className="button button-small button-danger"
        disabled={busy}
        onClick={() => setConfirming(true)}
      >
        Cancel sale
      </button>
    </>
  );
}

function SaleRow(props: RowProps) {
  const { data } = props.stored.record;
  const cancelled = data.status === 'cancelled';
  const invoice = data.invoice ? String(data.invoice) : '';
  return (
    <tr className={cancelled ? 'row-deleted' : undefined}>
      <th scope="row">{String(data.date)}</th>
      <td>{String(data.clientName ?? data.client)}</td>
      <td className="amount">
        {formatMoney(Number(data.total ?? 0), String(data.currency ?? ''))}
      </td>
      <td>
        {invoice ? (
          <a className="link" href={`#/invoices/view/${invoice.toLowerCase()}`}>
            {invoice}
          </a>
        ) : (
          'Not made yet'
        )}
      </td>
      <td>
        {cancelled
          ? 'Cancelled'
          : data.stockPosted === 'yes'
            ? 'Stock reduced'
            : 'Stock not reduced'}
      </td>
      {props.editable && (
        <td className="cell-actions">
          <SaleActions {...props} />
        </td>
      )}
    </tr>
  );
}

function SalesTable({ records, ...rest }: Omit<RowProps, 'stored'> & { records: StoredRecord[] }) {
  if (records.length === 0) return <Empty>No sales yet.</Empty>;
  return (
    <div className="table-wrap" tabIndex={0} role="region" aria-label="Sales table">
      <table>
        <thead>
          <tr>
            <th scope="col">Date</th>
            <th scope="col">Client</th>
            <th scope="col">Total</th>
            <th scope="col">Invoice</th>
            <th scope="col">Stock</th>
            {rest.editable && <th scope="col">Actions</th>}
          </tr>
        </thead>
        <tbody>
          {records.map((stored) => (
            <SaleRow key={stored.record.id} stored={stored} {...rest} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Runs a sale action, then reloads the lists and reports what happened. */
function useSaleActions(session: Session, state: CollectionState) {
  const data = useSaleData(session);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result | null>(null);

  async function run(done: string, work: () => Promise<SaleOutcome>): Promise<boolean> {
    setBusy(true);
    setResult(null);
    let next: Result;
    try {
      const { problems } = await work();
      next = problems.length ? { ok: false, messages: problems } : { ok: true, messages: [done] };
    } catch (caught) {
      next = { ok: false, messages: [caught instanceof Error ? caught.message : 'It failed.'] };
    }
    await Promise.all([state.reload(), data.reload()]);
    setResult(next);
    setBusy(false);
    return next.ok;
  }

  const contextFor = (clientId: string) =>
    saleContext(session, data.company, data.clients.find((c) => c.id === clientId) ?? null);

  return {
    data,
    busy,
    result,
    create: (draft: SaleDraft) =>
      run('Sale saved, stock reduced and invoice made.', async () => {
        const context = contextFor(draft.client);
        const now = new Date();
        const request = saleRequest(draft, context.client.name, session.actor, now);
        return completeSale(context, await context.stores.sales.save(request), now);
      }),
    finish: (stored: StoredRecord) =>
      run('Sale completed.', () =>
        completeSale(contextFor(String(stored.record.data.client)), stored, new Date()),
      ),
    cancel: (stored: StoredRecord) =>
      run('Sale cancelled. Its stock is back and its invoice is cancelled.', () =>
        cancelSale(contextFor(String(stored.record.data.client)), stored, new Date()),
      ),
  };
}

function ResultNotice({ result }: { result: Result | null }) {
  if (!result) return null;
  return (
    <ul className={`notice notice-${result.ok ? 'success' : 'error'} problem-list`} role="status">
      {result.messages.map((message) => (
        <li key={message}>{message}</li>
      ))}
    </ul>
  );
}

function SalesIntro({ status, error }: { status: string; error: string | null }) {
  return (
    <>
      <h2 id="sales-title">Sales</h2>
      <p className="hint">
        Saving a sale takes the goods out of stock and makes a numbered invoice. A sale is never
        edited: cancel it and enter it again, so the record stays honest.
      </p>
      {status === 'blocked' && (
        <Notice kind="error">
          Entering a sale needs access to Client data and Inventory. Ask the admin.
        </Notice>
      )}
      {status === 'error' && <Notice kind="error">{error}</Notice>}
    </>
  );
}

interface RecordsProps {
  session: Session;
  state: CollectionState;
  editable: boolean;
}

function SalesRecords({ session, state, editable }: RecordsProps) {
  return (
    <>
      <LogPanel log={state.log} />
      <ExchangePanel
        moduleId={MODULE_ID}
        def={SALES_DEF}
        records={state.records}
        actor={session.actor}
        canEdit={editable}
        busy={state.busy}
        onApply={state.applyImport}
      />
    </>
  );
}

/** Sales entry. Saving a sale reduces stock in Inventory and makes its invoice. */
export function SalesTab({ session }: { session: Session }) {
  const editable = canEdit(session.access[MODULE_ID] ?? 'none');
  const state = useCollection(session.storeFor(MODULE_ID), SALES_DEF, session.actor);
  const actions = useSaleActions(session, state);
  const [formOpen, setFormOpen] = useState(false);
  const { data } = actions;

  if (state.status === 'loading') return <Loading label="Loading sales…" />;
  if (state.status === 'error') {
    return (
      <ErrorState message={state.error ?? 'Could not load.'} onRetry={() => void state.reload()} />
    );
  }
  return (
    <section aria-labelledby="sales-title" className="manager">
      <SalesIntro status={data.status} error={data.error} />
      {editable && data.status === 'ready' && !formOpen && (
        <div className="actions">
          <button type="button" className="button button-primary" onClick={() => setFormOpen(true)}>
            New sale
          </button>
        </div>
      )}
      <ResultNotice result={actions.result} />
      {formOpen && (
        <SaleForm
          data={data}
          busy={actions.busy}
          onCancel={() => setFormOpen(false)}
          onSave={(draft) => void actions.create(draft).then((ok) => ok && setFormOpen(false))}
        />
      )}
      <SalesTable
        records={state.records}
        editable={editable}
        busy={actions.busy}
        onFinish={(stored) => void actions.finish(stored)}
        onCancel={(stored) => void actions.cancel(stored)}
      />
      <SalesRecords session={session} state={state} editable={editable} />
    </section>
  );
}
