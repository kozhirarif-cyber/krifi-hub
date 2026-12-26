import { describe, expect, it } from 'vitest';
import { canEdit, createTokenStore, fetchAccess, fetchActor, levelFromPermissions } from './auth';
import { decodeBase64, encodeBase64 } from './base64';
import { parseCsv, rowsToObjects, toCsv } from './csv';
import { createGitHubClient, describeFailure, GitHubError } from './githubClient';
import { buildLogMessage, parseLogMessage } from './logMessage';
import { createRecord } from './records';
import { actor, fakeFetch, notesDef, t0 } from './testHelpers';

describe('base64', () => {
  it('round-trips text in any language', () => {
    const text = 'Krifi Caffè — قاوە — 咖啡 ☕';
    expect(decodeBase64(encodeBase64(text))).toBe(text);
  });

  it('ignores the line breaks GitHub puts in file bodies', () => {
    expect(decodeBase64('SGVs\nbG8=\n')).toBe('Hello');
  });
});

describe('csv', () => {
  it('quotes commas, quotes and line breaks', () => {
    const csv = toCsv(
      ['a', 'b'],
      [
        { a: 'x,y', b: 'say "hi"' },
        { a: 'two\nlines', b: null },
      ],
    );
    expect(csv).toBe('a,b\r\n"x,y","say ""hi"""\r\n"two\nlines",\r\n');
  });

  it('parses what it writes, including a leading byte-order mark', () => {
    const rows = [
      { a: 'x,y', b: 'say "hi"' },
      { a: 'two\nlines', b: '5' },
    ];
    const parsed = rowsToObjects(parseCsv(`\uFEFF${toCsv(['a', 'b'], rows)}`));
    expect(parsed).toEqual(rows);
  });

  it('skips blank lines and accepts a last line without a line break', () => {
    expect(parseCsv('a,b\n\n1,2')).toEqual([
      ['a', 'b'],
      ['1', '2'],
    ]);
  });
});

describe('log message', () => {
  const record = createRecord(notesDef, { title: 'A' }, actor, t0, 'N-1');

  it('round-trips the action, record and changes', () => {
    const changes = [{ field: 'title', before: null, after: 'A' }];
    const message = buildLogMessage({ record, action: 'create', changes });
    expect(message.split('\n')[0]).toBe('[create] notes/N-1');
    expect(parseLogMessage(message)).toEqual({
      action: 'create',
      collection: 'notes',
      recordId: 'N-1',
      changes,
    });
  });

  it('shortens very long values', () => {
    const changes = [{ field: 'details', before: null, after: 'x'.repeat(500) }];
    const parsed = parseLogMessage(buildLogMessage({ record, action: 'update', changes }));
    expect(String(parsed?.changes[0].after).length).toBe(121);
  });

  it('ignores history entries written by something else', () => {
    expect(parseLogMessage('Initial commit')).toBeNull();
    expect(parseLogMessage('[hack] notes/N-1')).toBeNull();
    expect(parseLogMessage('[create] notes/N-1\n\nchanges: not json')?.changes).toEqual([]);
  });
});

describe('github client', () => {
  it('sends the key as a bearer token and returns the JSON body', async () => {
    const { fetchImpl, calls } = fakeFetch([{ body: { login: 'sample-user', name: null } }]);
    const client = createGitHubClient('sample-key', fetchImpl);
    expect(await fetchActor(client)).toEqual({ login: 'sample-user', name: 'sample-user' });
    expect(calls[0].url).toBe('https://api.github.com/user');
    expect(calls[0].headers.Authorization).toBe('Bearer sample-key');
  });

  it('explains a rejected key', async () => {
    const { fetchImpl } = fakeFetch([{ status: 401, body: { message: 'Bad credentials' } }]);
    const client = createGitHubClient('bad', fetchImpl);
    await expect(client.rest('GET', '/user')).rejects.toMatchObject({
      name: 'GitHubError',
      status: 401,
      message: expect.stringContaining('did not accept'),
    });
  });

  it('reports a network failure as status 0', async () => {
    const client = createGitHubClient('k', async () => {
      throw new TypeError('offline');
    });
    await expect(client.rest('GET', '/user')).rejects.toMatchObject({ status: 0 });
  });

  it('turns GraphQL errors into GitHubError', async () => {
    const { fetchImpl } = fakeFetch([
      { body: { errors: [{ message: 'Could not resolve repo' }] } },
    ]);
    const client = createGitHubClient('k', fetchImpl);
    await expect(client.graphql('query', {})).rejects.toBeInstanceOf(GitHubError);
  });

  it('describes failures in plain words', () => {
    expect(describeFailure(403, true, '')).toContain('hourly request limit');
    expect(describeFailure(403, false, '')).toContain('not allowed');
    expect(describeFailure(404, false, '')).toContain('Not found');
    expect(describeFailure(503, false, '')).toContain('trouble');
  });
});

describe('access levels', () => {
  it('maps GitHub permissions to a level', () => {
    expect(levelFromPermissions(undefined)).toBe('none');
    expect(levelFromPermissions({ pull: true })).toBe('read');
    expect(levelFromPermissions({ pull: true, push: true })).toBe('edit');
    expect(levelFromPermissions({ pull: true, push: true, admin: true })).toBe('admin');
    expect(canEdit('read')).toBe(false);
    expect(canEdit('edit')).toBe(true);
  });

  it('treats an invisible repository as no access', async () => {
    const { fetchImpl } = fakeFetch([
      { status: 404, body: { message: 'Not Found' } },
      { body: { permissions: { pull: true, push: true } } },
    ]);
    const client = createGitHubClient('k', fetchImpl);
    expect(await fetchAccess(client, 'o', 'hidden')).toBe('none');
    expect(await fetchAccess(client, 'o', 'open')).toBe('edit');
  });
});

describe('token store', () => {
  function memoryStore() {
    const map = new Map<string, string>();
    return {
      getItem: (key: string) => map.get(key) ?? null,
      setItem: (key: string, value: string) => void map.set(key, value),
      removeItem: (key: string) => void map.delete(key),
      size: () => map.size,
    };
  }

  it('keeps the key in one place only and clears both', () => {
    const remembered = memoryStore();
    const tabOnly = memoryStore();
    const store = createTokenStore(remembered, tabOnly);
    store.save('sample-key', true);
    expect(remembered.size()).toBe(1);
    store.save('sample-key', false);
    expect(remembered.size()).toBe(0);
    expect(store.load()).toBe('sample-key');
    store.clear();
    expect(store.load()).toBeNull();
  });
});
