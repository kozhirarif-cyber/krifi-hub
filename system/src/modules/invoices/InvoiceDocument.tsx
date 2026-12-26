import type { RecordData, RecordEnvelope } from '../../core/types';
import { lineTotal, parseLines } from '../sales/lines';
import type { SaleLine } from '../sales/lines';
import { formatMoney } from './balance';

interface Props {
  invoice: RecordEnvelope;
  /** The saved layout choices, or null to use the defaults. */
  layout: RecordData | null;
}

/** The layout choices with their defaults filled in. */
export function layoutOptions(layout: RecordData | null) {
  const pick = (key: string, fallback: string) => String(layout?.[key] ?? '') || fallback;
  const paper = pick('paper', 'A4');
  return {
    template: pick('template', 'classic'),
    paper: ['A4', 'A5', 'letter'].includes(paper) ? paper : 'A4',
    title: pick('title', 'Invoice'),
    showProductId: pick('showProductId', 'no') === 'yes',
    showUnit: pick('showUnit', 'yes') === 'yes',
    showSignatures: pick('showSignatures', 'no') === 'yes',
    footer: pick('footer', ''),
  };
}

type Options = ReturnType<typeof layoutOptions>;

function Block({ title, lines }: { title: string; lines: string[] }) {
  const shown = lines.filter((line) => line.trim() !== '');
  return (
    <div className="invoice-block">
      <h3>{title}</h3>
      {shown.length === 0 ? <p>Not filled in</p> : shown.map((line) => <p key={line}>{line}</p>)}
    </div>
  );
}

interface LinesProps {
  lines: SaleLine[];
  currency: string;
  options: Options;
}

function LinesTable({ lines, currency, options }: LinesProps) {
  return (
    <div className="invoice-scroll" tabIndex={0} role="region" aria-label="Invoice lines">
      <table className="invoice-lines">
        <thead>
          <tr>
            <th scope="col">#</th>
            {options.showProductId && <th scope="col">Product ID</th>}
            <th scope="col">Description</th>
            <th scope="col">Quantity</th>
            {options.showUnit && <th scope="col">Unit</th>}
            <th scope="col">Unit price</th>
            <th scope="col">Amount</th>
          </tr>
        </thead>
        <tbody>
          {lines.map((line, index) => (
            <tr key={line.product}>
              <td>{index + 1}</td>
              {options.showProductId && <td>{line.product.toUpperCase()}</td>}
              <td>{line.name}</td>
              <td>{line.quantity}</td>
              {options.showUnit && <td>{line.unit}</td>}
              <td className="amount">{formatMoney(line.unitPrice, currency)}</td>
              <td className="amount">{formatMoney(lineTotal(line), currency)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Sums({ data, currency }: { data: RecordData; currency: string }) {
  const amount = (key: string) => Number(data[key] ?? 0);
  const row = (label: string, value: number, strong = false) => (
    <div className={strong ? 'invoice-total' : undefined}>
      <dt>{label}</dt>
      <dd>{formatMoney(value, currency)}</dd>
    </div>
  );
  return (
    <dl className="invoice-sums">
      {row('Subtotal', amount('subtotal'))}
      {amount('discount') > 0 && row('Discount', -amount('discount'))}
      {amount('tax') > 0 && row(`Tax (${amount('taxRate')}%)`, amount('tax'))}
      {row('Total', amount('total'), true)}
    </dl>
  );
}

function Signatures() {
  return (
    <div className="invoice-signatures">
      <p>Issued by</p>
      <p>Received by</p>
    </div>
  );
}

/** The invoice as it is printed. Everything on it comes from the saved invoice itself. */
export function InvoiceDocument({ invoice, layout }: Props) {
  const { data } = invoice;
  const options = layoutOptions(layout);
  const currency = String(data.currency ?? '');
  const text = (key: string) => String(data[key] ?? '');
  return (
    <article className={`invoice invoice-${options.template}`}>
      <header className="invoice-head">
        <div>
          <p className="invoice-company">{text('sellerName') || 'Company name not set'}</p>
          {[text('sellerAddress'), text('sellerPhone'), text('sellerEmail')]
            .filter(Boolean)
            .map((line) => (
              <p key={line}>{line}</p>
            ))}
        </div>
        <div className="invoice-meta">
          <h2>{options.title}</h2>
          <p>Number: {text('number')}</p>
          <p>Date: {text('date')}</p>
        </div>
      </header>
      {data.status === 'cancelled' && <p className="invoice-stamp">Cancelled</p>}
      <Block
        title="Bill to"
        lines={[
          text('clientName'),
          text('clientAddress'),
          text('clientPhone'),
          text('clientTaxNumber') && `Tax number: ${text('clientTaxNumber')}`,
        ]}
      />
      <LinesTable lines={parseLines(data.lines)} currency={currency} options={options} />
      <Sums data={data} currency={currency} />
      {text('note') && <p className="invoice-note">{text('note')}</p>}
      {options.showSignatures && <Signatures />}
      {options.footer && <footer className="invoice-footer">{options.footer}</footer>}
    </article>
  );
}
