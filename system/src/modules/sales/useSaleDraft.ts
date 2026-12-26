import { useState } from 'react';
import type { RecordEnvelope } from '../../core/types';
import { unitPrice } from '../clients/pricing';
import type { SaleDraft, SaleLine } from './lines';
import type { SaleData } from './useSaleData';

/** One line while it is being typed: numbers are still text. */
export interface DraftLine {
  key: number;
  product: string;
  quantity: string;
  unitPrice: string;
}

interface FormState {
  date: string;
  client: string;
  lines: DraftLine[];
  discount: string;
  taxRate: string;
  currency: string;
  note: string;
}

function blankLine(key: number): DraftLine {
  return { key, product: '', quantity: '1', unitPrice: '' };
}

function numberOf(text: string): number {
  return text.trim() === '' ? 0 : Number(text);
}

function find(records: RecordEnvelope[], id: string): RecordEnvelope | null {
  return records.find((record) => record.id === id) ?? null;
}

/** Turns what was typed into the sale to check and save. */
export function toDraft(state: FormState, products: RecordEnvelope[]): SaleDraft {
  const lines: SaleLine[] = state.lines.map((line) => {
    const product = find(products, line.product);
    return {
      product: line.product,
      name: String(product?.data.name ?? ''),
      unit: String(product?.data.unit ?? ''),
      quantity: numberOf(line.quantity),
      unitPrice: numberOf(line.unitPrice),
    };
  });
  return {
    date: state.date,
    client: state.client,
    lines,
    discount: numberOf(state.discount),
    taxRate: numberOf(state.taxRate),
    currency: state.currency,
    note: state.note.trim(),
  };
}

/** Holds the sale being typed and fills in prices from the client's price list. */
export function useSaleDraft(data: SaleData) {
  const [state, setState] = useState<FormState>(() => ({
    date: new Date().toISOString().slice(0, 10),
    client: '',
    lines: [blankLine(1)],
    discount: '',
    taxRate: String(data.company?.taxRate ?? ''),
    currency: String(data.company?.currency ?? 'USD'),
    note: '',
  }));

  const priceOf = (clientId: string, productId: string): string => {
    const product = find(data.products, productId);
    if (!product) return '';
    return String(unitPrice(data.prices, find(data.clients, clientId), product));
  };

  return {
    state,
    draft: toDraft(state, data.products),
    setField: (part: Partial<Omit<FormState, 'lines' | 'client'>>) =>
      setState((current) => ({ ...current, ...part })),
    /** A different client can mean different prices, so every line is priced again. */
    setClient: (client: string) =>
      setState((current) => ({
        ...current,
        client,
        lines: current.lines.map((line) =>
          line.product ? { ...line, unitPrice: priceOf(client, line.product) } : line,
        ),
      })),
    setLine: (key: number, part: Partial<DraftLine>) =>
      setState((current) => ({
        ...current,
        lines: current.lines.map((line) => {
          if (line.key !== key) return line;
          const priced = part.product ? { unitPrice: priceOf(current.client, part.product) } : {};
          return { ...line, ...priced, ...part };
        }),
      })),
    addLine: () =>
      setState((current) => ({
        ...current,
        lines: [...current.lines, blankLine(Math.max(0, ...current.lines.map((l) => l.key)) + 1)],
      })),
    removeLine: (key: number) =>
      setState((current) => ({ ...current, lines: current.lines.filter((l) => l.key !== key) })),
  };
}

export type SaleDraftState = ReturnType<typeof useSaleDraft>;
