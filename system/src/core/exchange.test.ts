import { describe, expect, it } from 'vitest';
import {
  buildExport,
  ImportError,
  parseExport,
  planCsvImport,
  planImport,
  recordsToCsv,
} from './exchange';
import { createRecord, deleteRecord, updateRecord } from './records';
import { actor, notesDef, otherActor, t0, t1 } from './testHelpers';
import type { StoredRecord } from './types';

const first = createRecord(notesDef, { title: 'First', quantity: 2 }, actor, t0, 'N-1');
const second = createRecord(notesDef, { title: 'Second', quantity: 5 }, actor, t0, 'N-2');
const stored: StoredRecord[] = [
  { record: first, revision: 'r1' },
  { record: second, revision: 'r2' },
];

describe('backup file', () => {
  it('exports and reads back the same records', () => {
    const file = buildExport('admin', { notes: [first, second] }, actor, t1);
    const parsed = parseExport(JSON.stringify(file));
    expect(parsed.collections.notes).toEqual([first, second]);
    expect(parsed.exportedBy).toBe('sample-user');
  });

  it('refuses files that are not backups', () => {
    expect(() => parseExport('not json')).toThrow(ImportError);
    expect(() => parseExport('{"format":"something-else"}')).toThrow('not a backup');
    const wrongVersion = { ...buildExport('admin', {}, actor, t1), version: 99 };
    expect(() => parseExport(JSON.stringify(wrongVersion))).toThrow('not supported');
  });

  it('refuses damaged or misplaced records', () => {
    const damaged = buildExport('admin', { notes: [{ ...first, id: '../x' }] }, actor, t1);
    expect(() => parseExport(JSON.stringify(damaged))).toThrow('damaged');
    const misplaced = buildExport('admin', { other: [first] }, actor, t1);
    expect(() => parseExport(JSON.stringify(misplaced))).toThrow('another section');
  });
});

describe('planImport', () => {
  it('sorts incoming records into add, update and unchanged', () => {
    const changed = updateRecord(first, { title: 'First edited', quantity: 2 }, actor, t1);
    const added = createRecord(notesDef, { title: 'Third' }, actor, t1, 'N-3');
    const plan = planImport(stored, [changed, second, added], otherActor, t1);
    expect(plan.add).toEqual([added]);
    expect(plan.unchanged).toBe(1);
    expect(plan.update).toHaveLength(1);
    expect(plan.update[0].current.revision).toBe('r1');
    expect(plan.update[0].next).toMatchObject({
      data: { title: 'First edited' },
      version: 2,
      updatedBy: 'second-user',
      createdBy: 'sample-user',
    });
  });

  it('carries a deletion across as an update', () => {
    const plan = planImport(stored, [deleteRecord(first, actor, t1)], actor, t1);
    expect(plan.update[0].next.deletedAt).toBe(t1.toISOString());
  });
});

describe('csv import and export', () => {
  it('exports a header plus one row per record', () => {
    const lines = recordsToCsv(notesDef, [first, deleteRecord(second, actor, t1)]).split('\r\n');
    expect(lines[0]).toBe('id,title,quantity,date,details,status,updatedAt,updatedBy');
    expect(lines[1]).toContain('N-1,First,2,,,active');
    expect(lines[2]).toContain('N-2,Second,5,,,deleted');
  });

  it('re-importing an untouched export changes nothing', () => {
    const csv = recordsToCsv(notesDef, [first, second]);
    const result = planCsvImport(notesDef, stored, csv, actor, t1);
    expect(result.errors).toEqual([]);
    expect(result.plan).toMatchObject({ add: [], update: [], unchanged: 2 });
  });

  it('updates rows with a known ID and adds rows without one', () => {
    const csv = 'id,title,quantity\nN-1,First,9\n,Brand new,1\n';
    const result = planCsvImport(notesDef, stored, csv, actor, t1);
    expect(result.errors).toEqual([]);
    expect(result.plan.update[0].next.data.quantity).toBe(9);
    expect(result.plan.add).toHaveLength(1);
    expect(result.plan.add[0]).toMatchObject({ data: { title: 'Brand new', quantity: 1 } });
  });

  it('reports invalid rows with their line number and does not plan them', () => {
    const csv = 'id,title,quantity\n,,3\nN-404,Ghost,1\n,Fine,abc\n';
    const result = planCsvImport(notesDef, stored, csv, actor, t1);
    expect(result.errors).toEqual([
      'Row 2: Title is required.',
      'Row 3: ID N-404 does not exist.',
      'Row 4: Quantity must be a number.',
    ]);
    expect(result.plan.add).toEqual([]);
    expect(result.plan.update).toEqual([]);
  });
});
