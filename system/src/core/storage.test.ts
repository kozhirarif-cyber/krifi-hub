import { describe, expect, it } from 'vitest';
import { decodeBase64 } from './base64';
import { createGitHubClient } from './githubClient';
import { buildLogMessage } from './logMessage';
import { createRecord, diffData, updateRecord } from './records';
import { createGitHubStorage } from './storageGithub';
import { createMemoryStorage } from './storageMemory';
import { actor, fakeFetch, notesDef, t0, t1 } from './testHelpers';
import { ConflictError } from './types';

const record = createRecord(notesDef, { title: 'A' }, actor, t0, 'N-1');
const createRequest = {
  record,
  revision: null,
  action: 'create' as const,
  changes: diffData({}, record.data),
};

describe('memory storage', () => {
  it('saves, lists and logs a record', async () => {
    const store = createMemoryStorage(actor, () => t0);
    const saved = await store.save(createRequest);
    expect(saved.revision).toBe('rev-1');
    expect(await store.list('notes')).toEqual([saved]);
    expect(await store.list('other')).toEqual([]);
    const log = await store.history('notes');
    expect(log[0]).toMatchObject({ action: 'create', recordId: 'N-1', by: 'sample-user' });
  });

  it('refuses a save based on an old revision', async () => {
    const store = createMemoryStorage(actor);
    const saved = await store.save(createRequest);
    const next = updateRecord(record, { title: 'B' }, actor, t1);
    await store.save({ record: next, revision: saved.revision, action: 'update', changes: [] });
    await expect(
      store.save({ record: next, revision: saved.revision, action: 'update', changes: [] }),
    ).rejects.toBeInstanceOf(ConflictError);
    await expect(store.save(createRequest)).rejects.toBeInstanceOf(ConflictError);
  });

  it('keeps the log newest first and can filter by record', async () => {
    const store = createMemoryStorage(actor);
    const saved = await store.save(createRequest);
    const next = updateRecord(record, { title: 'B' }, actor, t1);
    await store.save({ record: next, revision: saved.revision, action: 'update', changes: [] });
    expect((await store.history('notes')).map((e) => e.action)).toEqual(['update', 'create']);
    expect(await store.history('notes', 'N-9')).toEqual([]);
  });
});

describe('github storage', () => {
  it('lists records from one request and skips files that are not records', async () => {
    const entries = [
      { name: 'N-1.json', oid: 'sha-1', object: { text: JSON.stringify(record) } },
      { name: 'broken.json', oid: 'sha-2', object: { text: '{not json' } },
      { name: 'README.md', oid: 'sha-3', object: { text: 'hello' } },
    ];
    const { fetchImpl, calls } = fakeFetch([
      { body: { data: { repository: { object: { entries } } } } },
    ]);
    const store = createGitHubStorage(createGitHubClient('k', fetchImpl), 'owner', 'repo');
    expect(await store.list('notes')).toEqual([{ record, revision: 'sha-1' }]);
    expect(calls[0].body).toMatchObject({ variables: { expression: 'HEAD:data/notes' } });
  });

  it('returns an empty list when the folder does not exist yet', async () => {
    const { fetchImpl } = fakeFetch([{ body: { data: { repository: { object: null } } } }]);
    const store = createGitHubStorage(createGitHubClient('k', fetchImpl), 'owner', 'repo');
    expect(await store.list('notes')).toEqual([]);
  });

  it('saves a record as one file with a log message', async () => {
    const { fetchImpl, calls } = fakeFetch([
      { status: 201, body: { content: { sha: 'sha-new' } } },
    ]);
    const store = createGitHubStorage(createGitHubClient('k', fetchImpl), 'owner', 'repo');
    const saved = await store.save(createRequest);
    expect(saved.revision).toBe('sha-new');
    expect(calls[0].method).toBe('PUT');
    expect(calls[0].url).toBe(
      'https://api.github.com/repos/owner/repo/contents/data/notes/N-1.json',
    );
    const body = calls[0].body as { message: string; content: string; sha?: string };
    expect(body.message).toBe(buildLogMessage(createRequest));
    expect(JSON.parse(decodeBase64(body.content))).toEqual(record);
    expect(body.sha).toBeUndefined();
  });

  it('sends the revision on update and reports a clash', async () => {
    const { fetchImpl, calls } = fakeFetch([{ status: 409, body: { message: 'does not match' } }]);
    const store = createGitHubStorage(createGitHubClient('k', fetchImpl), 'owner', 'repo');
    const request = { ...createRequest, revision: 'sha-old', action: 'update' as const };
    await expect(store.save(request)).rejects.toBeInstanceOf(ConflictError);
    expect((calls[0].body as { sha: string }).sha).toBe('sha-old');
  });

  it('refuses record IDs that are not safe file names', async () => {
    const { fetchImpl, calls } = fakeFetch([]);
    const store = createGitHubStorage(createGitHubClient('k', fetchImpl), 'owner', 'repo');
    const bad = { ...createRequest, record: { ...record, id: '../../x' } };
    await expect(store.save(bad)).rejects.toThrow('Invalid record ID');
    expect(calls).toHaveLength(0);
  });

  it('reads the log from history and ignores unrelated entries', async () => {
    const commits = [
      {
        sha: 'c2',
        commit: {
          message: buildLogMessage(createRequest),
          author: { name: 'Sample User', date: '2026-12-25T10:00:00Z' },
        },
        author: { login: 'sample-user' },
      },
      { sha: 'c1', commit: { message: 'Initial commit', author: null }, author: null },
    ];
    const { fetchImpl, calls } = fakeFetch([{ body: commits }]);
    const store = createGitHubStorage(createGitHubClient('k', fetchImpl), 'owner', 'repo');
    const log = await store.history('notes', 'N-1');
    expect(log).toEqual([
      {
        id: 'c2',
        at: '2026-12-25T10:00:00Z',
        by: 'sample-user',
        action: 'create',
        collection: 'notes',
        recordId: 'N-1',
        changes: createRequest.changes,
      },
    ]);
    expect(calls[0].url).toContain('path=data%2Fnotes%2FN-1.json');
  });
});
