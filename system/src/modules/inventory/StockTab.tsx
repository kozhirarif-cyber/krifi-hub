import { useState } from 'react';
import type { Session } from '../../core/session';
import { downloadText } from '../../ui/ExchangePanel';
import { Empty, ErrorState, Loading } from '../../ui/States';
import { useLists } from '../../ui/useLists';
import { MOVEMENTS_DEF, PRODUCTS_DEF } from './defs';
import { batchLevels, stockLevels, stockToCsv, totalValue } from './stock';
import type { BatchLevel, BatchStatus, StockLevel, StockStatus } from './stock';

const LISTS = [PRODUCTS_DEF.name, MOVEMENTS_DEF.name];

const STOCK_TEXT: Record<StockStatus, string> = {
  ok: 'In stock',
  low: 'Low: time to reorder',
  out: 'Out of stock',
  negative: 'Below zero: check the movements',
};

const BATCH_TEXT: Record<BatchStatus, string> = {
  ok: 'Fine',
  soon: 'Expires soon',
  expired: 'Expired',
  'no-date': 'No expiry date',
};

function badgeClass(fine: boolean): string {
  return fine ? 'badge badge-edit' : 'badge badge-warn';
}

function LevelsTable({ levels }: { levels: StockLevel[] }) {
  return (
    <div className="table-wrap" tabIndex={0} role="region" aria-label="Stock table">
      <table>
        <thead>
          <tr>
            <th scope="col">Product</th>
            <th scope="col">In stock</th>
            <th scope="col">Reorder at</th>
            <th scope="col">Value at cost</th>
            <th scope="col">Status</th>
          </tr>
        </thead>
        <tbody>
          {levels.map((level) => (
            <tr key={level.productId}>
              <th scope="row">
                {level.name} <span className="hint">({level.code})</span>
              </th>
              <td>
                {level.onHand} {level.unit}
              </td>
              <td>{level.reorderLevel ?? 'Not set'}</td>
              <td>{level.value ?? 'No cost price'}</td>
              <td>
                <span className={badgeClass(level.status === 'ok')}>
                  {STOCK_TEXT[level.status]}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function daysText(row: BatchLevel): string {
  if (row.daysLeft === null) return '';
  if (row.daysLeft < 0) return `${-row.daysLeft} days ago`;
  return row.daysLeft === 0 ? 'today' : `in ${row.daysLeft} days`;
}

function BatchesTable({ rows }: { rows: BatchLevel[] }) {
  return (
    <div className="table-wrap" tabIndex={0} role="region" aria-label="Batches table">
      <table>
        <thead>
          <tr>
            <th scope="col">Product</th>
            <th scope="col">Batch</th>
            <th scope="col">Left</th>
            <th scope="col">Expiry date</th>
            <th scope="col">Status</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={`${row.productId}/${row.batch}`}>
              <th scope="row">
                {row.name} <span className="hint">({row.code})</span>
              </th>
              <td>{row.batch || 'No batch number'}</td>
              <td>{row.remaining}</td>
              <td>
                {row.expiry ?? 'Not set'} <span className="hint">{daysText(row)}</span>
              </td>
              <td>
                <span className={badgeClass(row.status === 'ok')}>{BATCH_TEXT[row.status]}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

interface ViewProps {
  levels: StockLevel[];
  batches: BatchLevel[];
  onReload(): void;
}

function StockView({ levels, batches, onReload }: ViewProps) {
  const [attentionOnly, setAttentionOnly] = useState(false);
  const attention = levels.filter((level) => level.status !== 'ok');
  const shown = attentionOnly ? attention : levels;
  const fileName = `inventory-stock-${new Date().toISOString().slice(0, 10)}.csv`;
  return (
    <>
      <p role="status">
        Products: {levels.length}. Needing attention: {attention.length}. Stock value at cost:{' '}
        <strong>{totalValue(levels)}</strong>.
      </p>
      <div className="actions">
        <button type="button" className="button" onClick={onReload}>
          Reload
        </button>
        <button
          type="button"
          className="button"
          onClick={() => downloadText(fileName, `\uFEFF${stockToCsv(levels)}`, 'text/csv')}
        >
          Download stock (CSV)
        </button>
        <label className="check">
          <input
            type="checkbox"
            checked={attentionOnly}
            onChange={(event) => setAttentionOnly(event.target.checked)}
          />
          Only products that need attention
        </label>
      </div>
      {shown.length === 0 ? (
        <Empty>Every product is in stock.</Empty>
      ) : (
        <LevelsTable levels={shown} />
      )}
      <h3>Batches and expiry dates</h3>
      <p className="hint">
        What is left of each delivery, soonest expiry first. Stock that leaves without a batch
        number is counted against the batch that expires first.
      </p>
      {batches.length === 0 ? <Empty>No stock on hand.</Empty> : <BatchesTable rows={batches} />}
    </>
  );
}

/** What is in stock right now. Nothing is typed here: it is worked out from the movements. */
export function StockTab({ session }: { session: Session }) {
  const { status, lists, error, reload } = useLists(session.storeFor('inventory'), LISTS);
  const products = (lists[PRODUCTS_DEF.name] ?? []).map((stored) => stored.record);
  const movements = (lists[MOVEMENTS_DEF.name] ?? []).map((stored) => stored.record);
  const levels = stockLevels(products, movements);
  const today = new Date().toISOString().slice(0, 10);

  return (
    <section aria-labelledby="stock-title">
      <h2 id="stock-title">Stock</h2>
      <p className="hint">
        Worked out from every stock movement. To change a number, record a movement on the “Stock in
        and out” tab.
      </p>
      {status === 'loading' && <Loading label="Counting stock…" />}
      {status === 'error' && (
        <ErrorState message={error ?? 'Could not load.'} onRetry={() => void reload()} />
      )}
      {status === 'ready' && levels.length === 0 && (
        <Empty>No products yet. Add your products on the Products tab first.</Empty>
      )}
      {status === 'ready' && levels.length > 0 && (
        <StockView
          levels={levels}
          batches={batchLevels(products, movements, today)}
          onReload={() => void reload()}
        />
      )}
    </section>
  );
}
