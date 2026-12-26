import { describe, expect, it } from 'vitest';
import { ACCESS_DEF, fetchOwnAccess, resolveLevel } from './access';
import { createRequest } from './actions';
import { encodeBase64 } from './base64';
import { createGitHubClient } from './githubClient';
import { deleteRecord, validateData } from './records';
import { openDemoSession, openSession } from './session';
import { compareSharing, createGitHubSharing, createMemorySharing } from './sharing';
import { actor, routedFetch, t0, t1 } from './testHelpers';
import type { RecordEnvelope } from './types';

function entry(username: string, level: string): RecordEnvelope {
  return createRequest(ACCESS_DEF, { username, level }, actor, t0).record;
}

function fileBody(record: RecordEnvelope) {
  return { sha: 'abc', content: encodeBase64(JSON.stringify(record)) };
}

describe('access list', () => {
  it('names each entry after the username, in lower case', () => {
    const record = entry('Sample-Person', 'edit');
    expect(record.id).toBe('sample-person');
    expect(record.collection).toBe('access');
  });

  it('accepts only the listed levels and valid usernames', () => {
    expect(validateData(ACCESS_DEF, { username: 'a-b', level: 'edit' })).toEqual({});
    expect(validateData(ACCESS_DEF, { username: 'a b', level: 'edit' }).username).toMatch(/only/);
    expect(validateData(ACCESS_DEF, { username: 'a', level: 'admin' }).level).toMatch(/choices/);
    expect(validateData(ACCESS_DEF, { username: '', level: '' })).toHaveProperty('level');
  });

  it('lets the list lower the level but never raise it', () => {
    const edit = entry('p', 'edit');
    const read = entry('p', 'read');
    expect(resolveLevel('admin', read)).toBe('admin');
    expect(resolveLevel('none', edit)).toBe('none');
    expect(resolveLevel('edit', edit)).toBe('edit');
    expect(resolveLevel('edit', read)).toBe('read');
    expect(resolveLevel('read', edit)).toBe('read');
  });

  it('gives read-only without an entry and nothing after removal', () => {
    expect(resolveLevel('edit', null)).toBe('read');
    expect(resolveLevel('edit', deleteRecord(entry('p', 'edit'), actor, t1))).toBe('none');
  });

  it('reads the own entry and treats a missing one as none', async () => {
    const record = entry('Sample-User', 'edit');
    const { fetchImpl, calls } = routedFetch({
      '/repos/o/r/contents/data/access/sample-user.json': { body: fileBody(record) },
    });
    const client = createGitHubClient('k', fetchImpl);
    expect(await fetchOwnAccess(client, 'o', 'r', 'Sample-User')).toEqual(record);
    expect(await fetchOwnAccess(client, 'o', 'r', 'someone-else')).toBeNull();
    expect(calls).toHaveLength(2);
  });
});

describe('session levels', () => {
  const modules = [
    { id: 'admin', repo: 'data-admin' },
    { id: 'sales', repo: 'data-sales' },
    { id: 'stock', repo: 'data-stock' },
  ];
  const push = { body: { permissions: { pull: true, push: true } } };

  it('applies each department’s own access list at sign-in', async () => {
    const { fetchImpl } = routedFetch({
      '/user': { body: { login: 'Sample-User', name: null } },
      '/repos/owner/data-admin': push,
      '/repos/owner/data-sales': push,
      '/repos/owner/data-sales/contents/data/access/sample-user.json': {
        body: fileBody(entry('sample-user', 'edit')),
      },
    });
    const session = await openSession('key', 'owner', modules, fetchImpl);
    expect(session.access).toEqual({ admin: 'read', sales: 'edit', stock: 'none' });
    expect(() => session.sharingFor('nope')).toThrow('Unknown department');
  });

  it('gives the demo full access to every screen', () => {
    expect(openDemoSession(modules).access).toEqual({
      admin: 'admin',
      sales: 'admin',
      stock: 'admin',
    });
  });
});

describe('sharing', () => {
  it('reads collaborators and open invitations from GitHub', async () => {
    const { fetchImpl, calls } = routedFetch({
      '/repos/o/r/collaborators?affiliation=direct&per_page=100': {
        body: [{ login: 'owner' }, { login: 'Person-A' }],
      },
      '/repos/o/r/invitations?per_page=100': {
        body: [
          { id: 7, invitee: { login: 'person-b' } },
          { id: 8, invitee: null },
        ],
      },
    });
    const state = await createGitHubSharing(createGitHubClient('k', fetchImpl), 'o', 'r').list();
    expect(state).toEqual({
      collaborators: ['owner', 'Person-A'],
      invitations: [{ id: 7, login: 'person-b' }],
    });
    expect(calls.every((call) => call.method === 'GET')).toBe(true);
  });

  it('invites, cancels and removes with the right requests', async () => {
    const { fetchImpl, calls } = routedFetch({
      'PUT https://api.github.com/repos/o/r/collaborators/person-a': { status: 201, body: {} },
      'DELETE https://api.github.com/repos/o/r/collaborators/person-a': { status: 204 },
      'DELETE https://api.github.com/repos/o/r/invitations/7': { status: 204 },
    });
    const sharing = createGitHubSharing(createGitHubClient('k', fetchImpl), 'o', 'r');
    await sharing.invite('person-a');
    await sharing.cancelInvitation(7);
    await sharing.removeCollaborator('person-a');
    expect(calls.map((call) => call.method)).toEqual(['PUT', 'DELETE', 'DELETE']);
    await expect(sharing.invite('nobody')).rejects.toThrow('Not found');
  });

  it('keeps demo sharing in memory', async () => {
    const sharing = createMemorySharing();
    await sharing.invite('Person-A');
    await sharing.invite('person-a');
    expect((await sharing.list()).invitations).toEqual([{ id: 1, login: 'Person-A' }]);
    sharing.accept('person-a');
    expect(await sharing.list()).toEqual({ collaborators: ['Person-A'], invitations: [] });
    await sharing.removeCollaborator('PERSON-A');
    await sharing.invite('person-b');
    await sharing.cancelInvitation(2);
    expect(await sharing.list()).toEqual({ collaborators: [], invitations: [] });
  });

  it('lines the access list up with GitHub', () => {
    const records = [
      entry('active', 'edit'),
      entry('waiting', 'read'),
      entry('new', 'read'),
      deleteRecord(entry('removed', 'edit'), actor, t1),
      deleteRecord(entry('gone', 'edit'), actor, t1),
    ];
    const state = {
      collaborators: ['Owner', 'Active', 'removed', 'stranger'],
      invitations: [
        { id: 1, login: 'waiting' },
        { id: 2, login: 'guest' },
      ],
    };
    expect(compareSharing(records, state, 'owner')).toEqual([
      { login: 'active', level: 'edit', status: 'active', invitationId: null },
      { login: 'guest', level: null, status: 'unlisted-invite', invitationId: 2 },
      { login: 'new', level: 'read', status: 'not-invited', invitationId: null },
      { login: 'removed', level: null, status: 'unlisted', invitationId: null },
      { login: 'stranger', level: null, status: 'unlisted', invitationId: null },
      { login: 'waiting', level: 'read', status: 'invited', invitationId: 1 },
    ]);
  });
});
