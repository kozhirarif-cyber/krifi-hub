import type { RecordData, RecordEnvelope, StoredRecord } from '../../core/types';

/** Which price a client pays for a product. */

function numberOf(value: RecordData[string] | undefined): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

/** The price of a product on one price list, or null when the list does not have it. */
export function listPrice(
  prices: RecordEnvelope[],
  priceListId: string | null,
  productId: string,
): number | null {
  if (!priceListId) return null;
  const line = prices.find(
    (price) =>
      !price.deletedAt && price.data.priceList === priceListId && price.data.product === productId,
  );
  return line ? numberOf(line.data.price) : null;
}

/**
 * The price to charge: the client's price list first, then the product's
 * normal selling price, then zero so that a missing price is easy to spot.
 */
export function unitPrice(
  prices: RecordEnvelope[],
  client: RecordEnvelope | null,
  product: RecordEnvelope,
): number {
  const priceListId = client?.data.priceList ? String(client.data.priceList) : null;
  return listPrice(prices, priceListId, product.id) ?? numberOf(product.data.sellPrice) ?? 0;
}

/** A product can have only one price per price list. Used as the prices' save rule. */
export function priceProblem(
  data: RecordData,
  records: StoredRecord[],
  editingId: string | null,
): string | null {
  const clash = records.some(
    ({ record }) =>
      !record.deletedAt &&
      record.id !== editingId &&
      record.data.priceList === data.priceList &&
      record.data.product === data.product,
  );
  return clash ? 'This product already has a price on this list. Edit that line instead.' : null;
}
