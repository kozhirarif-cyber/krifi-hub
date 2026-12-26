import { useState } from 'react';
import type { FormEvent } from 'react';
import { CURRENCY_OPTIONS } from '../../core/currencies';
import type { RecordEnvelope } from '../../core/types';
import { onHand } from '../inventory/stock';
import { formatMoney } from '../invoices/balance';
import { lineTotal, saleProblems, totals } from './lines';
import type { SaleDraft } from './lines';
import type { SaleData } from './useSaleData';
import { useSaleDraft } from './useSaleDraft';
import type { DraftLine, SaleDraftState } from './useSaleDraft';

interface Props {
  data: SaleData;
  busy: boolean;
  onSave(draft: SaleDraft): void;
  onCancel(): void;
}

function active(records: RecordEnvelope[]): RecordEnvelope[] {
  return records
    .filter((record) => !record.deletedAt && record.data.status !== 'closed')
    .sort((a, b) => String(a.data.name).localeCompare(String(b.data.name)));
}

interface RowProps {
  line: DraftLine;
  index: number;
  products: RecordEnvelope[];
  form: SaleDraftState;
  currency: string;
}

interface NumberCellProps {
  label: string;
  value: string;
  onChange(value: string): void;
}

function NumberCell({ label, value, onChange }: NumberCellProps) {
  return (
    <td>
      <input
        type="text"
        inputMode="decimal"
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </td>
  );
}

function LineRow({ line, index, products, form, currency }: RowProps) {
  const n = index + 1;
  const amount = lineTotal({
    quantity: Number(line.quantity) || 0,
    unitPrice: Number(line.unitPrice) || 0,
  });
  return (
    <tr>
      <td>
        <select
          aria-label={`Product, line ${n}`}
          value={line.product}
          onChange={(event) => form.setLine(line.key, { product: event.target.value })}
        >
          <option value="">Choose…</option>
          {products.map((product) => (
            <option key={product.id} value={product.id}>
              {String(product.data.name)} ({String(product.data.productId ?? product.id)})
            </option>
          ))}
        </select>
      </td>
      <NumberCell
        label={`Quantity, line ${n}`}
        value={line.quantity}
        onChange={(quantity) => form.setLine(line.key, { quantity })}
      />
      <NumberCell
        label={`Unit price, line ${n}`}
        value={line.unitPrice}
        onChange={(unitPrice) => form.setLine(line.key, { unitPrice })}
      />
      <td className="amount">{formatMoney(amount, currency)}</td>
      <td>
        <button
          type="button"
          className="button button-small"
          onClick={() => form.removeLine(line.key)}
        >
          Remove<span className="sr-only"> line {n}</span>
        </button>
      </td>
    </tr>
  );
}

function LinesEditor({ form, products }: { form: SaleDraftState; products: RecordEnvelope[] }) {
  return (
    <>
      <div className="table-wrap" tabIndex={0} role="region" aria-label="Sale lines">
        <table className="lines">
          <thead>
            <tr>
              <th scope="col">Product</th>
              <th scope="col">Quantity</th>
              <th scope="col">Unit price</th>
              <th scope="col">Line total</th>
              <th scope="col">
                <span className="sr-only">Remove</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {form.state.lines.map((line, index) => (
              <LineRow
                key={line.key}
                line={line}
                index={index}
                products={products}
                form={form}
                currency={form.state.currency}
              />
            ))}
          </tbody>
        </table>
      </div>
      <button type="button" className="button" onClick={form.addLine}>
        Add another product
      </button>
    </>
  );
}

function HeaderFields({ form, clients }: { form: SaleDraftState; clients: RecordEnvelope[] }) {
  const { state } = form;
  return (
    <div className="filters">
      <div className="field">
        <label htmlFor="sale-client">Client (required)</label>
        <select
          id="sale-client"
          value={state.client}
          onChange={(event) => form.setClient(event.target.value)}
        >
          <option value="">Choose…</option>
          {clients.map((client) => (
            <option key={client.id} value={client.id}>
              {String(client.data.name)}
            </option>
          ))}
        </select>
      </div>
      <div className="field">
        <label htmlFor="sale-date">Date (required)</label>
        <input
          id="sale-date"
          type="date"
          value={state.date}
          onChange={(event) => form.setField({ date: event.target.value })}
        />
      </div>
      <div className="field">
        <label htmlFor="sale-currency">Currency</label>
        <select
          id="sale-currency"
          value={state.currency}
          onChange={(event) => form.setField({ currency: event.target.value })}
        >
          {CURRENCY_OPTIONS.map((option) => (
            <option key={option.value}>{option.value}</option>
          ))}
        </select>
      </div>
    </div>
  );
}

function SumFields({ form }: { form: SaleDraftState }) {
  const { state, draft } = form;
  const sums = totals(draft.lines, draft.discount || 0, draft.taxRate || 0);
  const money = (amount: number) => formatMoney(amount, state.currency);
  return (
    <>
      <div className="filters">
        <div className="field">
          <label htmlFor="sale-discount">Discount (amount)</label>
          <input
            id="sale-discount"
            type="text"
            inputMode="decimal"
            value={state.discount}
            onChange={(event) => form.setField({ discount: event.target.value })}
          />
        </div>
        <div className="field">
          <label htmlFor="sale-tax">Tax rate (%)</label>
          <input
            id="sale-tax"
            type="text"
            inputMode="decimal"
            value={state.taxRate}
            onChange={(event) => form.setField({ taxRate: event.target.value })}
          />
        </div>
        <div className="field">
          <label htmlFor="sale-note">Note on the invoice</label>
          <input
            id="sale-note"
            type="text"
            maxLength={500}
            value={state.note}
            onChange={(event) => form.setField({ note: event.target.value })}
          />
        </div>
      </div>
      <p className="totals" role="status">
        Subtotal {money(sums.subtotal)} · Discount {money(sums.discount)} · Tax {money(sums.tax)} ·{' '}
        <strong>Total {money(sums.total)}</strong>
      </p>
    </>
  );
}

/** Entering a sale: client, products with prices filled in, and the sums worked out live. */
export function SaleForm({ data, busy, onSave, onCancel }: Props) {
  const form = useSaleDraft(data);
  const [problems, setProblems] = useState<string[]>([]);
  const movements = data.movements;

  function submit(event: FormEvent) {
    event.preventDefault();
    const found = saleProblems(form.draft, (product) => onHand(movements, product));
    setProblems(found);
    if (found.length === 0) onSave(form.draft);
  }

  return (
    <form className="card" onSubmit={submit} noValidate aria-label="New sale">
      <h3>New sale</h3>
      <HeaderFields form={form} clients={active(data.clients)} />
      <LinesEditor form={form} products={active(data.products)} />
      <SumFields form={form} />
      {problems.length > 0 && (
        <ul className="notice notice-error problem-list" role="alert">
          {problems.map((problem) => (
            <li key={problem}>{problem}</li>
          ))}
        </ul>
      )}
      <div className="actions">
        <button type="submit" className="button button-primary" disabled={busy}>
          {busy ? 'Saving…' : 'Save sale and make invoice'}
        </button>
        <button type="button" className="button" onClick={onCancel} disabled={busy}>
          Cancel
        </button>
      </div>
    </form>
  );
}
