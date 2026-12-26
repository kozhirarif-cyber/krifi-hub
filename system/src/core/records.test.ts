import { describe, expect, it } from 'vitest';
import {
  cleanData,
  createRecord,
  deleteRecord,
  diffData,
  isRecordEnvelope,
  isValidCollectionName,
  isValidId,
  newId,
  restoreRecord,
  updateRecord,
  validateData,
} from './records';
import { actor, notesDef, otherActor, t0, t1 } from './testHelpers';

describe('ids and names', () => {
  it('builds an ID from prefix, time and a random tail', () => {
    expect(newId('N', t0, () => 0)).toBe(`N-${t0.getTime().toString(36).toUpperCase()}-0000`);
    expect(isValidId(newId('N', t0))).toBe(true);
  });

  it('rejects IDs and names that could escape their folder', () => {
    expect(isValidId('../secret')).toBe(false);
    expect(isValidId('a/b')).toBe(false);
    expect(isValidId('')).toBe(false);
    expect(isValidCollectionName('notes')).toBe(true);
    expect(isValidCollectionName('Notes')).toBe(false);
    expect(isValidCollectionName('a/b')).toBe(false);
  });
});

describe('record lifecycle', () => {
  const created = createRecord(notesDef, { title: 'First' }, actor, t0, 'N-1');

  it('creates version 1 owned by the actor', () => {
    expect(created).toMatchObject({
      id: 'N-1',
      collection: 'notes',
      version: 1,
      createdBy: 'sample-user',
      updatedBy: 'sample-user',
      deletedAt: null,
    });
    expect(created.createdAt).toBe(t0.toISOString());
  });

  it('updates data, version and editor but keeps the creator', () => {
    const updated = updateRecord(created, { title: 'Second' }, otherActor, t1);
    expect(updated.data.title).toBe('Second');
    expect(updated.version).toBe(2);
    expect(updated.createdBy).toBe('sample-user');
    expect(updated.updatedBy).toBe('second-user');
    expect(created.data.title).toBe('First');
  });

  it('deleting keeps the data and records who and when', () => {
    const deleted = deleteRecord(created, otherActor, t1);
    expect(deleted.data).toEqual(created.data);
    expect(deleted.deletedAt).toBe(t1.toISOString());
    expect(deleted.deletedBy).toBe('second-user');
  });

  it('restoring clears the deleted marks', () => {
    const restored = restoreRecord(deleteRecord(created, actor, t1), actor, t1);
    expect(restored.deletedAt).toBeNull();
    expect(restored.deletedBy).toBeNull();
    expect(restored.version).toBe(3);
  });
});

describe('diffData', () => {
  it('lists only the fields that changed, with old and new values', () => {
    expect(diffData({ a: 1, b: 'x', c: null }, { a: 2, b: 'x', d: true })).toEqual([
      { field: 'a', before: 1, after: 2 },
      { field: 'd', before: null, after: true },
    ]);
  });

  it('treats a missing field and null as the same', () => {
    expect(diffData({ a: null }, {})).toEqual([]);
  });
});

describe('validateData', () => {
  it('accepts valid data', () => {
    expect(validateData(notesDef, { title: 'Ok', quantity: 3, date: '2026-12-25' })).toEqual({});
  });

  it('reports each invalid field', () => {
    const errors = validateData(notesDef, {
      title: '',
      quantity: -1,
      date: '25/12/2026',
    });
    expect(errors.title).toBe('Title is required.');
    expect(errors.quantity).toBe('Quantity must be 0 or more.');
    expect(errors.date).toContain('must be a date');
  });

  it('rejects text that is too long and numbers that are not numbers', () => {
    const errors = validateData(notesDef, { title: 'x'.repeat(21), quantity: 'many' });
    expect(errors.title).toContain('20 characters');
    expect(errors.quantity).toBe('Quantity must be a number.');
  });
});

describe('cleanData and isRecordEnvelope', () => {
  it('drops unknown fields and turns blanks into null', () => {
    expect(cleanData(notesDef, { title: 'A', details: '', extra: 'x' })).toEqual({
      title: 'A',
      quantity: null,
      date: null,
      details: null,
    });
  });

  it('recognises a real record and rejects look-alikes', () => {
    const record = createRecord(notesDef, { title: 'A' }, actor, t0, 'N-1');
    expect(isRecordEnvelope(record)).toBe(true);
    expect(isRecordEnvelope({ ...record, id: '../x' })).toBe(false);
    expect(isRecordEnvelope({ ...record, data: [] })).toBe(false);
    expect(isRecordEnvelope(null)).toBe(false);
  });
});
