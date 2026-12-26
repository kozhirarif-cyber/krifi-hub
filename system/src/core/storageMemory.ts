import { ConflictError } from './types';
import type { Actor, LogEntry, SaveRequest, RecordStore, StoredRecord } from './types';

/**
 * Keeps records in memory only. Used by the demo and by tests; it follows the
 * same rules as the GitHub storage, including the clash check.
 */
export function createMemoryStorage(actor: Actor, now: () => Date = () => new Date()): RecordStore {
  const records = new Map<string, StoredRecord>();
  const log: LogEntry[] = [];
  let counter = 0;
  const keyOf = (collection: string, id: string) => `${collection}/${id}`;

  return {
    async list(collection) {
      return [...records.values()]
        .filter((s) => s.record.collection === collection)
        .map((s) => structuredClone(s));
    },

    async save(request: SaveRequest) {
      const key = keyOf(request.record.collection, request.record.id);
      const current = records.get(key);
      if ((current?.revision ?? null) !== request.revision) throw new ConflictError();
      counter += 1;
      const stored: StoredRecord = {
        record: structuredClone(request.record),
        revision: `rev-${counter}`,
      };
      records.set(key, stored);
      log.unshift({
        id: `log-${counter}`,
        at: now().toISOString(),
        by: actor.login,
        action: request.action,
        collection: request.record.collection,
        recordId: request.record.id,
        changes: structuredClone(request.changes),
      });
      return structuredClone(stored);
    },

    async history(collection, recordId, page = 1) {
      if (page > 1) return [];
      return log
        .filter((e) => !collection || e.collection === collection)
        .filter((e) => !recordId || e.recordId === recordId)
        .map((e) => structuredClone(e));
    },
  };
}
