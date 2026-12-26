import { describe, expect, it } from 'vitest';
import {
  createRequest,
  deleteRequest,
  importRequests,
  restoreRequest,
  updateRequest,
} from './actions';
import { planImport } from './exchange';
import { createRecord, updateRecord } from './records';
import { openDemoSession, openSession } from './session';
import { actor, fakeFetch, notesDef, t0, t1 } from './testHelpers';
import type { StoredRecord } from './types';

const stored: StoredRecord = {
  record: createRecord(notesDef, { title: 'A', quantity: 1 }, actor, t0, 'N-1'),
  revision: 'r1',
};

describe('save requests', () => {
  it('create lists every filled field as a change and has no revision', () => {
    const request = createRequest(notesDef, { title: 'A', extra: 'dropped' }, actor, t0);
    expect(request.revision).toBeNull();
    expect(request.action).toBe('create');
    expect(request.record.data).toEqual({ title: 'A', quantity: null, date: null, details: null });
    expect(request.changes).toEqual([{ field: 'title', before: null, after: 'A' }]);
  });

  it('update carries the revision and only the changed fields', () => {
    const request = updateRequest(notesDef, stored, { title: 'A', quantity: 4 }, actor, t1);
    expect(request.revision).toBe('r1');
    expect(request.changes).toEqual([{ field: 'quantity', before: 1, after: 4 }]);
    expect(request.record.version).toBe(2);
  });

  it('delete and restore keep the data', () => {
    const removed = deleteRequest(stored, actor, t1);
    expect(removed.action).toBe('delete');
    expect(removed.record.data).toEqual(stored.record.data);
    expect(removed.record.deletedAt).not.toBeNull();
    const back = restoreRequest({ record: removed.record, revision: 'r2' }, actor, t1);
    expect(back.record.deletedAt).toBeNull();
    expect(back.revision).toBe('r2');
  });

  it('an import plan becomes one request per added or updated record', () => {
    const edited = updateRecord(stored.record, { title: 'B', quantity: 1 }, actor, t1);
    const added = createRecord(notesDef, { title: 'C' }, actor, t1, 'N-2');
    const requests = importRequests(planImport([stored], [edited, added], actor, t1));
    expect(requests.map((r) => [r.record.id, r.revision, r.action])).toEqual([
      ['N-2', null, 'import'],
      ['N-1', 'r1', 'import'],
    ]);
  });
});

describe('sessions', () => {
  const modules = [
    { id: 'admin', repo: 'data-admin' },
    { id: 'sales', repo: 'data-sales' },
  ];

  it('signs in and finds the access level of each department', async () => {
    const { fetchImpl, calls } = fakeFetch([
      { body: { login: 'sample-user', name: 'Sample User' } },
      { body: { permissions: { pull: true, push: true, admin: true } } },
      { status: 404, body: { message: 'Not Found' } },
    ]);
    const session = await openSession('sample-key', 'owner', modules, fetchImpl);
    expect(session.actor.login).toBe('sample-user');
    expect(session.access).toEqual({ admin: 'admin', sales: 'none' });
    expect(calls.map((c) => c.url)).toContain('https://api.github.com/repos/owner/data-sales');
    expect(() => session.storeFor('nope')).toThrow('Unknown department');
  });

  it('fails sign-in when GitHub rejects the key', async () => {
    const { fetchImpl } = fakeFetch([{ status: 401, body: { message: 'Bad credentials' } }]);
    await expect(openSession('bad', 'owner', modules, fetchImpl)).rejects.toThrow('did not accept');
  });

  it('the demo keeps each department separate and saves nothing outside', async () => {
    const session = openDemoSession(modules);
    expect(session.demo).toBe(true);
    await session.storeFor('admin').save(createRequest(notesDef, { title: 'A' }, actor, t0));
    expect(await session.storeFor('admin').list('notes')).toHaveLength(1);
    expect(await session.storeFor('sales').list('notes')).toHaveLength(0);
  });
});
