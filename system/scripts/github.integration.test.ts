import { afterAll, describe, expect, it } from 'vitest';
import { DATA_OWNER } from '../src/config';
import { createRequest, deleteRequest, updateRequest } from '../src/core/actions';
import { createGitHubClient } from '../src/core/githubClient';
import { openSession } from '../src/core/session';
import { compareSharing } from '../src/core/sharing';
import { readRecordFile } from '../src/core/storageGithub';
import { ConflictError } from '../src/core/types';
import type { CollectionDef } from '../src/core/types';
import { findModule, MODULES } from '../src/modules/registry';

/**
 * Runs the real save path against the real private data repository.
 * Needs an access key in GH_TOKEN; without one the whole file is skipped.
 *   GH_TOKEN=$(gh auth token) npm run test:integration
 * The test record is removed again at the end.
 */
const token = process.env.GH_TOKEN ?? '';
const repo = findModule('admin')?.repo ?? '';

const def: CollectionDef = {
  name: 'integration-test',
  label: 'Integration test',
  idPrefix: 'IT',
  fields: [
    { key: 'title', label: 'Title', type: 'text', required: true },
    { key: 'quantity', label: 'Quantity', type: 'number' },
  ],
};

describe.skipIf(!token)('real GitHub storage', () => {
  let recordId = '';

  afterAll(async () => {
    if (!recordId) return;
    const client = createGitHubClient(token);
    const path = `/repos/${DATA_OWNER}/${repo}/contents/data/${def.name}/${recordId}.json`;
    const file = await client.rest<{ sha: string }>('GET', path);
    await client.rest('DELETE', path, {
      message: 'test: remove integration record',
      sha: file.sha,
    });
  });

  it('signs in, saves, detects a clash, soft-deletes and logs every step', async () => {
    const session = await openSession(token, DATA_OWNER, MODULES);
    expect(session.access.admin).toBe('admin');
    const store = session.storeFor('admin');
    const actor = session.actor;

    const created = await store.save(
      createRequest(def, { title: 'Kurdish قاوە and Caffè', quantity: 1 }, actor, new Date()),
    );
    recordId = created.record.id;
    expect(created.revision).toMatch(/^[0-9a-f]{40}$/);

    const listed = await store.list(def.name);
    expect(listed.find((s) => s.record.id === recordId)).toEqual(created);

    const updated = await store.save(
      updateRequest(def, created, { title: 'Changed', quantity: 2 }, actor, new Date()),
    );
    await expect(
      store.save(updateRequest(def, created, { title: 'Stale', quantity: 3 }, actor, new Date())),
    ).rejects.toBeInstanceOf(ConflictError);

    await store.save(deleteRequest(updated, actor, new Date()));
    const client = createGitHubClient(token);
    const onDisk = await readRecordFile(client, DATA_OWNER, repo, def.name, recordId);
    expect(onDisk?.record.deletedAt).not.toBeNull();
    expect(onDisk?.record.data).toEqual({ title: 'Changed', quantity: 2 });

    const log = await store.history(def.name, recordId);
    expect(log.map((entry) => entry.action)).toEqual(['delete', 'update', 'create']);
    expect(log.every((entry) => entry.by === actor.login)).toBe(true);
    expect(log[1].changes).toEqual([
      { field: 'quantity', before: 1, after: 2 },
      { field: 'title', before: 'Kurdish قاوە and Caffè', after: 'Changed' },
    ]);
  });

  it('reads who the repository is shared with and the whole change log, changing nothing', async () => {
    const session = await openSession(token, DATA_OWNER, MODULES);
    const state = await session.sharingFor('admin').list();
    const rows = compareSharing([], state, DATA_OWNER);
    expect(rows.every((row) => row.status.startsWith('unlisted'))).toBe(true);
    expect(rows.some((row) => row.login === DATA_OWNER.toLowerCase())).toBe(false);

    const store = session.storeFor('admin');
    const log = await store.history();
    expect(log.length).toBeGreaterThan(0);
    expect(new Set(log.map((entry) => entry.collection)).size).toBeGreaterThan(0);
    expect(await store.history(undefined, undefined, 50)).toEqual([]);
    console.info(`shared with ${rows.length} other people; ${log.length} log entries on page 1`);
  });
});
