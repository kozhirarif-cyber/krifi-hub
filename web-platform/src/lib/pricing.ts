/** Server-side order math. Prices always come from the database, never from the browser. */

export const MAX_QTY_PER_LINE = 50

export type PricedProduct = {
  id: number | string
  slug: string
  name: string
  pack: string
  retailPrice: number
  inStock: boolean
}

export type CartLine = { slug: string; quantity: number }

export type OrderLine = {
  productId: PricedProduct['id']
  slug: string
  name: string
  pack: string
  unitPrice: number
  quantity: number
  lineTotal: number
}

export type OrderTotals = { lines: OrderLine[]; subtotal: number; deliveryFee: number; total: number }

export class PricingError extends Error {
  constructor(
    public code: 'empty' | 'unknown-product' | 'out-of-stock' | 'bad-quantity',
    public slug?: string,
  ) {
    super(code)
  }
}

export function computeOrder(cart: CartLine[], catalogue: PricedProduct[], deliveryFee: number): OrderTotals {
  // Merge duplicate lines so a product can't be priced twice.
  const merged = new Map<string, number>()
  for (const line of cart) merged.set(line.slug, (merged.get(line.slug) ?? 0) + line.quantity)
  if (merged.size === 0) throw new PricingError('empty')

  const bySlug = new Map(catalogue.map((p) => [p.slug, p]))
  const lines: OrderLine[] = []
  for (const [slug, quantity] of merged) {
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QTY_PER_LINE) {
      throw new PricingError('bad-quantity', slug)
    }
    const p = bySlug.get(slug)
    if (!p) throw new PricingError('unknown-product', slug)
    if (!p.inStock) throw new PricingError('out-of-stock', slug)
    lines.push({
      productId: p.id,
      slug,
      name: p.name,
      pack: p.pack,
      unitPrice: p.retailPrice,
      quantity,
      lineTotal: p.retailPrice * quantity,
    })
  }
  const subtotal = lines.reduce((s, l) => s + l.lineTotal, 0)
  return { lines, subtotal, deliveryFee, total: subtotal + deliveryFee }
}

/** Short, readable order reference, e.g. KR-7F3K9Q. Avoids 0/O and 1/I. */
export function makeOrderRef(random: () => number = Math.random): string {
  const alphabet = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'
  let s = ''
  for (let i = 0; i < 6; i++) s += alphabet[Math.floor(random() * alphabet.length)]
  return `KR-${s}`
}
