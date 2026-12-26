import type { Session } from '../../core/session';
import { Empty, ErrorState, Loading } from '../../ui/States';
import { useLists } from '../../ui/useLists';
import { INVOICES_DEF, LAYOUT_DEF, LAYOUT_ID } from './defs';
import { InvoiceDocument, layoutOptions } from './InvoiceDocument';

const LISTS = [INVOICES_DEF.name, LAYOUT_DEF.name];

/** One invoice, ready to print or to save as a PDF from the browser's print window. */
export function InvoiceView({ session, id }: { session: Session; id: string }) {
  const { status, lists, error, reload } = useLists(session.storeFor('invoices'), LISTS);
  const invoice = (lists[INVOICES_DEF.name] ?? []).find((stored) => stored.record.id === id);
  const layout =
    (lists[LAYOUT_DEF.name] ?? []).find((stored) => stored.record.id === LAYOUT_ID)?.record.data ??
    null;

  if (status === 'loading') return <Loading label="Loading the invoice…" />;
  if (status === 'error') {
    return <ErrorState message={error ?? 'Could not load.'} onRetry={() => void reload()} />;
  }
  return (
    <section aria-label="Invoice">
      <div className="actions no-print">
        <a className="button" href="#/invoices">
          <span aria-hidden="true">←</span> All invoices
        </a>
        {invoice && (
          <button type="button" className="button button-primary" onClick={() => window.print()}>
            Print or save as PDF
          </button>
        )}
      </div>
      {invoice ? (
        <>
          <style>{`@page { size: ${layoutOptions(layout).paper}; margin: 14mm; }`}</style>
          <InvoiceDocument invoice={invoice.record} layout={layout} />
        </>
      ) : (
        <Empty>There is no invoice with the number {id.toUpperCase()}.</Empty>
      )}
    </section>
  );
}
