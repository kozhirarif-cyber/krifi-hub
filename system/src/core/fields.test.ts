import { describe, expect, it } from 'vitest';
import { createRequest, duplicateMessage } from './actions';
import { planCsvImport } from './exchange';
import { createGitHubClient } from './githubClient';
import { appendLog, describeChanges, filterLog, logPeople, logToCsv, NO_FILTER } from './logView';
import { deleteRecord, displayValue, idFromData, validateData } from './records';
import { createGitHubStorage } from './storageGithub';
import { createMemoryStorage } from './storageMemory';
import { actor, fakeFetch, notesDef, t0, t1 } from './testHelpers';
import type { CollectionDef, LogEntry } from './types';

const peopleDef: CollectionDef = {
  name: 'people',
  label: 'People',
  idPrefix: 'P',
  idField: 'username',
  fields: [
    { key: 'username', label: 'Username', type: 'text', required: true },
    { key: 'email', label: 'Email', type: 'text', format: 'email' },
    { key: 'share', label: 'Share', type: 'number', min: 0, max: 100 },
    {
      key: 'unit',
      label: 'Unit',
      type: 'choice',
      options: [
        { value: 'case', label: 'Case' },
        { value: 'bottle', label: 'Bottle' },
      ],
    },
  ],
};

describe('field rules', () => {
  it('checks choices, email addresses and the upper limit', () => {
    const good = { username: 'a1', email: 'a@example.com', share: 100, unit: 'case' };
    expect(validateData(peopleDef, good)).toEqual({});
    const errors = validateData(peopleDef, { username: 'a1', email: 'a@b', share: 101, unit: 'x' });
    expect(Object.keys(errors).sort()).toEqual(['email', 'share', 'unit']);
    expect(errors.share).toBe('Share must be 100 or less.');
  });

  it('shows the label of a choice and nothing for an empty value', () => {
    const unit = peopleDef.fields[3];
    expect(displayValue(unit, 'case')).toBe('Case');
    expect(displayValue(unit, 'other')).toBe('other');
    expect(displayValue(unit, null)).toBe('');
    expect(displayValue(peopleDef.fields[2], 0)).toBe('0');
  });
});

describe('records named by a field', () => {
  it('takes the ID from the field, or generates one without it', () => {
    expect(idFromData(peopleDef, { username: 'Mixed-Case' })).toBe('mixed-case');
    expect(idFromData(notesDef, { title: 'x' })).toBeUndefined();
    expect(createRequest(peopleDef, { username: 'Abc' }, actor, t0).record.id).toBe('abc');
    expect(createRequest(notesDef, { title: 'x' }, actor, t0).record.id).toMatch(/^N-/);
  });

  it('accepts a fixed ID for one-of-a-kind records', () => {
    expect(createRequest(notesDef, { title: 'x' }, actor, t0, 'company').record.id).toBe('company');
  });

  it('rejects an ID field that would not be a valid ID', () => {
    expect(validateData(peopleDef, { username: 'has space' }).username).toMatch(/only letters/);
    expect(validateData(peopleDef, { username: '' }).username).toBe('Username is required.');
  });

  it('explains a duplicate instead of saving it', () => {
    const stored = { record: createRequest(peopleDef, { username: 'abc' }, actor, t0).record };
    const live = [{ ...stored, revision: 'r1' }];
    const gone = [{ record: deleteRecord(stored.record, actor, t1), revision: 'r2' }];
    expect(duplicateMessage(peopleDef, { username: 'ABC' }, live)).toMatch(/already in this list/);
    expect(duplicateMessage(peopleDef, { username: 'abc' }, gone)).toMatch(/restore it/);
    expect(duplicateMessage(peopleDef, { username: 'new' }, live)).toBeNull();
    expect(duplicateMessage(notesDef, { title: 'abc' }, live)).toBeNull();
  });

  it('imports a spreadsheet by the ID field and reports repeats', () => {
    const existing = [
      { record: createRequest(peopleDef, { username: 'abc' }, actor, t0).record, revision: 'r1' },
    ];
    const csv = 'username,share\r\nABC,5\r\nnew-one,7\r\nnew-one,8\r\n';
    const { plan, errors } = planCsvImport(peopleDef, existing, csv, actor, t1);
    expect(plan.update.map((u) => u.next.id)).toEqual(['abc']);
    expect(plan.add.map((r) => r.id)).toEqual(['new-one']);
    expect(errors).toEqual(['Row 4: new-one appears more than once.']);
  });
});

function logEntry(id: string, by: string, action: LogEntry['action'], recordId: string): LogEntry {
  const changes = [{ field: 'title', before: null, after: `Title ${id}` }];
  return { id, at: '2026-12-25T10:00:00.000Z', by, action, collection: 'notes', recordId, changes };
}

describe('log view', () => {
  const entries = [
    logEntry('3', 'second-user', 'delete', 'N-2'),
    logEntry('2', 'sample-user', 'update', 'N-1'),
    logEntry('1', 'sample-user', 'create', 'N-1'),
  ];

  it('filters by person, action and text', () => {
    expect(filterLog(entries, NO_FILTER)).toHaveLength(3);
    expect(filterLog(entries, { ...NO_FILTER, by: 'sample-user' })).toHaveLength(2);
    expect(filterLog(entries, { ...NO_FILTER, action: 'delete' }).map((e) => e.id)).toEqual(['3']);
    expect(filterLog(entries, { ...NO_FILTER, text: ' TITLE 2 ' }).map((e) => e.id)).toEqual(['2']);
    expect(filterLog(entries, { by: 'second-user', action: 'create', text: '' })).toEqual([]);
  });

  it('lists the people and adds older pages without repeats', () => {
    expect(logPeople(entries)).toEqual(['sample-user', 'second-user']);
    const older = [entries[2], logEntry('0', 'sample-user', 'create', 'N-0')];
    expect(appendLog(entries, older).map((e) => e.id)).toEqual(['3', '2', '1', '0']);
  });

  it('writes the log as a spreadsheet', () => {
    expect(describeChanges(entries[0].changes)).toBe('title: empty -> Title 3');
    const lines = logToCsv(entries.slice(0, 1)).trim().split('\r\n');
    expect(lines[0]).toBe('when,who,action,section,record,changes');
    expect(lines[1]).toBe(
      '2026-12-25T10:00:00.000Z,second-user,delete,notes,N-2,title: empty -> Title 3',
    );
  });
});

describe('whole-department history', () => {
  it('asks GitHub for the data folder and the requested page', async () => {
    const { fetchImpl, calls } = fakeFetch([{ body: [] }, { body: [] }]);
    const store = createGitHubStorage(createGitHubClient('k', fetchImpl), 'o', 'r');
    await store.history(undefined, undefined, 3);
    await store.history('notes');
    expect(calls[0].url).toBe(
      'https://api.github.com/repos/o/r/commits?path=data&per_page=100&page=3',
    );
    expect(calls[1].url).toContain('path=data%2Fnotes&per_page=100&page=1');
  });

  it('returns every section from memory, on the first page only', async () => {
    const store = createMemoryStorage(actor);
    await store.save(createRequest(notesDef, { title: 'a' }, actor, t0));
    await store.save(createRequest(peopleDef, { username: 'abc' }, actor, t0));
    expect((await store.history()).map((e) => e.collection)).toEqual(['people', 'notes']);
    expect(await store.history(undefined, undefined, 2)).toEqual([]);
  });
});
