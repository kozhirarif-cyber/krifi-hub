import { useState } from 'react';
import type { Session } from '../../core/session';
import { downloadText } from '../../ui/ExchangePanel';
import { Empty, ErrorState, Loading } from '../../ui/States';
import { useLists } from '../../ui/useLists';
import { formatMoney } from '../invoices/balance';
import { monthToDate, reportToCsv, salesReport } from './salesReport';
import type { GroupBy, ReportFilter, ReportRow } from './salesReport';

const LISTS = ['sales'];

const GROUPS: { value: GroupBy; label: string; column: string; amount: string }[] = [
  {
    value: 'client',
    label: 'By client',
    column: 'Client',
    amount: 'Total (after discount and tax)',
  },
  {
    value: 'product',
    label: 'By product',
    column: 'Product',
    amount: 'Value (before discount and tax)',
  },
  { value: 'month', label: 'By month', column: 'Month', amount: 'Total (after discount and tax)' },
];

function Filters({
  filter,
  onChange,
}: {
  filter: ReportFilter;
  onChange(next: ReportFilter): void;
}) {
  const set = (part: Partial<ReportFilter>) => onChange({ ...filter, ...part });
  return (
    <div className="filters">
      <div className="field">
        <label htmlFor="report-from">From</label>
        <input
          id="report-from"
          type="date"
          value={filter.from}
          onChange={(e) => set({ from: e.target.value })}
        />
      </div>
      <div className="field">
        <label htmlFor="report-to">To</label>
        <input
          id="report-to"
          type="date"
          value={filter.to}
          onChange={(e) => set({ to: e.target.value })}
        />
      </div>
      <div className="field">
        <label htmlFor="report-group">Add up</label>
        <select
          id="report-group"
          value={filter.groupBy}
          onChange={(e) => set({ groupBy: e.target.value as GroupBy })}
        >
          {GROUPS.map((group) => (
            <option key={group.value} value={group.value}>
              {group.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}

function ReportTable({ rows, groupBy }: { rows: ReportRow[]; groupBy: GroupBy }) {
  const group = GROUPS.find((item) => item.value === groupBy) ?? GROUPS[0];
  return (
    <div className="table-wrap" tabIndex={0} role="region" aria-label="Sales report table">
      <table>
        <thead>
          <tr>
            <th scope="col">{group.column}</th>
            <th scope="col">Sales</th>
            <th scope="col">Quantity</th>
            <th scope="col">{group.amount}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={`${row.key}|${row.currency}`}>
              <th scope="row">{row.label || row.key}</th>
              <td>{row.sales}</td>
              <td>{row.quantity}</td>
              <td className="amount">{formatMoney(row.amount, row.currency)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Report({ session }: { session: Session }) {
  const today = new Date().toISOString().slice(0, 10);
  const [filter, setFilter] = useState<ReportFilter>({ ...monthToDate(today), groupBy: 'client' });
  const { status, lists, error, reload } = useLists(session.storeFor('sales'), LISTS);
  if (status === 'loading') return <Loading label="Adding up sales…" />;
  if (status === 'error')
    return <ErrorState message={error ?? 'Could not load.'} onRetry={() => void reload()} />;
  const rows = salesReport(
    (lists.sales ?? []).map((stored) => stored.record),
    filter,
  );
  const fileName = `sales-report-${filter.groupBy}-${today}.csv`;
  return (
    <>
      <Filters filter={filter} onChange={setFilter} />
      {rows.length === 0 ? (
        <Empty>No sales in these dates.</Empty>
      ) : (
        <ReportTable rows={rows} groupBy={filter.groupBy} />
      )}
      <div className="actions">
        <button
          type="button"
          className="button"
          disabled={rows.length === 0}
          onClick={() => downloadText(fileName, `\uFEFF${reportToCsv(rows)}`, 'text/csv')}
        >
          Download this report (CSV)
        </button>
      </div>
    </>
  );
}

/** Sales added up for any dates. Stock and unpaid invoices have their own pages. */
export function ReportsPage({ session }: { session: Session }) {
  const allowed = (session.access.sales ?? 'none') !== 'none';
  return (
    <main>
      <p className="eyebrow">Tool</p>
      <h1>Reports</h1>
      <p className="intro">
        Sales for the dates you choose. Cancelled sales are left out. For stock see Inventory, and
        for unpaid invoices see Invoices.
      </p>
      {allowed ? (
        <Report session={session} />
      ) : (
        <Empty>Reports need access to the Sales department.</Empty>
      )}
      <p>
        <a className="link" href="#/">
          <span aria-hidden="true">←</span> All departments
        </a>
      </p>
    </main>
  );
}
