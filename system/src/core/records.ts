import type {
  Actor,
  CollectionDef,
  FieldChange,
  FieldDef,
  RecordData,
  RecordEnvelope,
} from './types';

const ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9-]{0,63}$/;
const NAME_PATTERN = /^[a-z][a-z0-9-]{0,39}$/;

export function isValidId(id: string): boolean {
  return ID_PATTERN.test(id);
}

export function isValidCollectionName(name: string): boolean {
  return NAME_PATTERN.test(name);
}

/** IDs sort by creation time and do not need a shared counter. */
export function newId(prefix: string, now: Date, random: () => number = Math.random): string {
  const time = now.getTime().toString(36).toUpperCase();
  const tail = Math.floor(random() * 36 ** 4)
    .toString(36)
    .toUpperCase()
    .padStart(4, '0');
  return `${prefix}-${time}-${tail}`;
}

export function createRecord(
  def: CollectionDef,
  data: RecordData,
  actor: Actor,
  now: Date,
  id: string = newId(def.idPrefix, now),
): RecordEnvelope {
  const at = now.toISOString();
  return {
    id,
    collection: def.name,
    data,
    version: 1,
    createdAt: at,
    createdBy: actor.login,
    updatedAt: at,
    updatedBy: actor.login,
    deletedAt: null,
    deletedBy: null,
  };
}

function touch(record: RecordEnvelope, actor: Actor, now: Date): RecordEnvelope {
  return {
    ...record,
    version: record.version + 1,
    updatedAt: now.toISOString(),
    updatedBy: actor.login,
  };
}

export function updateRecord(
  record: RecordEnvelope,
  data: RecordData,
  actor: Actor,
  now: Date,
): RecordEnvelope {
  return { ...touch(record, actor, now), data };
}

/** Marks the record as removed. It stays in storage and can be restored. */
export function deleteRecord(record: RecordEnvelope, actor: Actor, now: Date): RecordEnvelope {
  return { ...touch(record, actor, now), deletedAt: now.toISOString(), deletedBy: actor.login };
}

export function restoreRecord(record: RecordEnvelope, actor: Actor, now: Date): RecordEnvelope {
  return { ...touch(record, actor, now), deletedAt: null, deletedBy: null };
}

export function diffData(before: RecordData, after: RecordData): FieldChange[] {
  const keys = [...new Set([...Object.keys(before), ...Object.keys(after)])].sort();
  return keys
    .filter((key) => (before[key] ?? null) !== (after[key] ?? null))
    .map((field) => ({ field, before: before[field] ?? null, after: after[field] ?? null }));
}

function checkField(field: FieldDef, value: RecordData[string] | undefined): string | null {
  const empty = value === undefined || value === null || value === '';
  if (empty) return field.required ? `${field.label} is required.` : null;
  if (field.type === 'number') {
    if (typeof value !== 'number' || !Number.isFinite(value)) {
      return `${field.label} must be a number.`;
    }
    if (field.min !== undefined && value < field.min) {
      return `${field.label} must be ${field.min} or more.`;
    }
    return null;
  }
  if (typeof value !== 'string') return `${field.label} must be text.`;
  if (field.type === 'date' && !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return `${field.label} must be a date like 2026-12-31.`;
  }
  if (field.maxLength !== undefined && value.length > field.maxLength) {
    return `${field.label} must be ${field.maxLength} characters or fewer.`;
  }
  return null;
}

/** Returns one message per invalid field; an empty object means valid. */
export function validateData(def: CollectionDef, data: RecordData): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const field of def.fields) {
    const message = checkField(field, data[field.key]);
    if (message) errors[field.key] = message;
  }
  return errors;
}

/** Keeps only the fields the collection defines, in a stable shape. */
export function cleanData(def: CollectionDef, data: RecordData): RecordData {
  const clean: RecordData = {};
  for (const field of def.fields) {
    const value = data[field.key];
    clean[field.key] = value === undefined || value === '' ? null : value;
  }
  return clean;
}

export function isRecordEnvelope(value: unknown): value is RecordEnvelope {
  if (typeof value !== 'object' || value === null) return false;
  const r = value as Record<string, unknown>;
  const text = (key: string) => typeof r[key] === 'string';
  const textOrNull = (key: string) => r[key] === null || typeof r[key] === 'string';
  return (
    text('id') &&
    isValidId(r.id as string) &&
    text('collection') &&
    isValidCollectionName(r.collection as string) &&
    typeof r.data === 'object' &&
    r.data !== null &&
    !Array.isArray(r.data) &&
    typeof r.version === 'number' &&
    text('createdAt') &&
    text('createdBy') &&
    text('updatedAt') &&
    text('updatedBy') &&
    textOrNull('deletedAt') &&
    textOrNull('deletedBy')
  );
}
