import { createRequest } from '../../core/actions';
import type { Actor, RecordData, RecordEnvelope, RecordStore } from '../../core/types';
import { MOVEMENTS_DEF } from '../inventory/defs';
import { RETURNS_DEF } from './defs';
import { saveOnce } from './posting';

/** Puts returned goods back into stock. Used after a return is added. */
export async function restockReturn(
  inventory: RecordStore | null,
  record: RecordEnvelope,
  actor: Actor,
  now: Date,
): Promise<string | null> {
  if (record.collection !== RETURNS_DEF.name || record.data.restock !== 'yes') return null;
  if (!inventory) return 'stock was not increased, because you cannot edit Inventory.';
  const data: RecordData = {
    date: record.data.date,
    product: record.data.product,
    type: 'in',
    quantity: record.data.quantity,
    note: `Return ${record.id}`,
  };
  try {
    await saveOnce(inventory, [createRequest(MOVEMENTS_DEF, data, actor, now, `${record.id}-R`)]);
    return null;
  } catch (error) {
    return `stock was not increased: ${error instanceof Error ? error.message : 'unknown error'}`;
  }
}
