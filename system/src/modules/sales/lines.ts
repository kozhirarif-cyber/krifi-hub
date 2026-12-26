/** The lines of a sale and the sums made from them. No storage, no screens. */

export interface SaleLine {
  product: string;
  name: string;
  unit: string;
  quantity: number;
  unitPrice: number;
}

export interface SaleDraft {
  date: string;
  client: string;
  lines: SaleLine[];
  discount: number;
  taxRate: number;
  currency: string;
  note: string;
}

export interface Totals {
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
}

export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function lineTotal(line: Pick<SaleLine, 'quantity' | 'unitPrice'>): number {
  return round2(line.quantity * line.unitPrice);
}

/** The discount is an amount taken off before tax, and never more than the subtotal. */
export function totals(lines: SaleLine[], discount: number, taxRate: number): Totals {
  const subtotal = round2(lines.reduce((sum, line) => sum + lineTotal(line), 0));
  const applied = round2(Math.min(Math.max(discount, 0), subtotal));
  const tax = round2(((subtotal - applied) * Math.max(taxRate, 0)) / 100);
  return { subtotal, discount: applied, tax, total: round2(subtotal - applied + tax) };
}

function isLine(value: unknown): value is SaleLine {
  if (typeof value !== 'object' || value === null) return false;
  const line = value as Record<string, unknown>;
  return (
    typeof line.product === 'string' &&
    typeof line.name === 'string' &&
    typeof line.unit === 'string' &&
    typeof line.quantity === 'number' &&
    typeof line.unitPrice === 'number'
  );
}

/** Lines are stored as text inside the sale and the invoice. Damaged text gives no lines. */
export function parseLines(value: unknown): SaleLine[] {
  if (typeof value !== 'string') return [];
  try {
    const parsed: unknown = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.filter(isLine) : [];
  } catch {
    return [];
  }
}

export function serializeLines(lines: SaleLine[]): string {
  return JSON.stringify(
    lines.map(({ product, name, unit, quantity, unitPrice }) => ({
      product,
      name,
      unit,
      quantity,
      unitPrice,
    })),
  );
}

function lineProblems(lines: SaleLine[], available: (product: string) => number | null): string[] {
  const problems: string[] = [];
  const seen = new Set<string>();
  lines.forEach((line, index) => {
    const label = line.name || `Line ${index + 1}`;
    if (!line.product) return problems.push(`Line ${index + 1}: choose a product.`);
    if (seen.has(line.product)) problems.push(`${label} appears twice. Put it on one line.`);
    seen.add(line.product);
    if (!(line.quantity > 0)) problems.push(`${label}: the quantity must be more than zero.`);
    if (!(line.unitPrice >= 0)) problems.push(`${label}: the price cannot be below zero.`);
    const inStock = available(line.product);
    if (inStock !== null && line.quantity > inStock) {
      problems.push(`${label}: only ${inStock} ${line.unit} in stock.`.replace('  ', ' '));
    }
  });
  return problems;
}

/** Everything that stops a sale from being saved, in plain words. Empty means fine. */
export function saleProblems(
  draft: SaleDraft,
  available: (product: string) => number | null,
): string[] {
  const problems: string[] = [];
  if (!/^\d{4}-\d{2}-\d{2}$/.test(draft.date)) problems.push('Choose the date of the sale.');
  if (!draft.client) problems.push('Choose a client.');
  if (draft.lines.length === 0) problems.push('Add at least one product.');
  problems.push(...lineProblems(draft.lines, available));
  const { subtotal } = totals(draft.lines, 0, 0);
  if (!(draft.discount >= 0)) problems.push('The discount cannot be below zero.');
  else if (draft.lines.length > 0 && draft.discount > subtotal) {
    problems.push('The discount is larger than the subtotal.');
  }
  if (!(draft.taxRate >= 0 && draft.taxRate <= 100)) {
    problems.push('The tax rate must be between 0 and 100.');
  }
  return problems;
}
