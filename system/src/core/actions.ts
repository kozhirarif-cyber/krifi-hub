import type { ImportPlan } from './exchange';
import {
  cleanData,
  createRecord,
  deleteRecord,
  diffData,
  idFromData,
  restoreRecord,
  updateRecord,
} from './records';
import type { Actor, CollectionDef, RecordData, SaveRequest, StoredRecord } from './types';

/** Each user action becomes one save request, which becomes one log entry. */

export function createRequest(
  def: CollectionDef,
  data: RecordData,
  actor: Actor,
  now: Date,
  id?: string,
): SaveRequest {
  const clean = cleanData(def, data);
  const record = createRecord(def, clean, actor, now, id ?? idFromData(def, clean));
  return { record, revision: null, action: 'create', changes: diffData({}, record.data) };
}

/** Says why a new record would clash with a stored one, or null when it would not. */
export function duplicateMessage(
  def: CollectionDef,
  data: RecordData,
  existing: StoredRecord[],
): string | null {
  const id = idFromData(def, data);
  const found = id ? existing.find((stored) => stored.record.id === id) : undefined;
  if (!found) return null;
  return found.record.deletedAt
    ? `${id} was deleted earlier. Show deleted records and restore it instead.`
    : `${id} is already in this list. Edit it instead.`;
}

export function updateRequest(
  def: CollectionDef,
  stored: StoredRecord,
  data: RecordData,
  actor: Actor,
  now: Date,
): SaveRequest {
  const clean = cleanData(def, data);
  return {
    record: updateRecord(stored.record, clean, actor, now),
    revision: stored.revision,
    action: 'update',
    changes: diffData(stored.record.data, clean),
  };
}

export function deleteRequest(stored: StoredRecord, actor: Actor, now: Date): SaveRequest {
  return {
    record: deleteRecord(stored.record, actor, now),
    revision: stored.revision,
    action: 'delete',
    changes: [],
  };
}

export function restoreRequest(stored: StoredRecord, actor: Actor, now: Date): SaveRequest {
  return {
    record: restoreRecord(stored.record, actor, now),
    revision: stored.revision,
    action: 'restore',
    changes: [],
  };
}

/** Turns an import plan into the saves that carry it out. */
export function importRequests(plan: ImportPlan): SaveRequest[] {
  const adds: SaveRequest[] = plan.add.map((record) => ({
    record,
    revision: null,
    action: 'import',
    changes: diffData({}, record.data),
  }));
  const updates: SaveRequest[] = plan.update.map(({ current, next }) => ({
    record: next,
    revision: current.revision,
    action: 'import',
    changes: diffData(current.record.data, next.data),
  }));
  return [...adds, ...updates];
}
