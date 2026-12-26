import { GitHubError } from './githubClient';
import type { GitHubClient } from './githubClient';
import { readRecordFile } from './storageGithub';
import type { AccessLevel, CollectionDef, RecordEnvelope } from './types';

/**
 * Every department keeps its own access list, in its own data repository, so
 * the list moves with the department. One record per person, named after the
 * person's GitHub username.
 */
export const ACCESS_DEF: CollectionDef = {
  name: 'access',
  label: 'Access list',
  idPrefix: 'A',
  idField: 'username',
  fields: [
    { key: 'username', label: 'GitHub username', type: 'text', required: true, maxLength: 39 },
    {
      key: 'level',
      label: 'Level',
      type: 'choice',
      required: true,
      options: [
        { value: 'read', label: 'Read only' },
        { value: 'edit', label: 'Can edit' },
      ],
    },
    { key: 'note', label: 'Note', type: 'text', maxLength: 120 },
  ],
};

/**
 * Combines what GitHub allows with the department's access list.
 * GitHub decides who can reach the data; the list can only lower that level.
 * The owner of the repository is always admin and cannot be locked out.
 */
export function resolveLevel(github: AccessLevel, own: RecordEnvelope | null): AccessLevel {
  if (github === 'admin' || github === 'none') return github;
  if (!own) return 'read';
  if (own.deletedAt) return 'none';
  return own.data.level === 'edit' && github === 'edit' ? 'edit' : 'read';
}

/** Reads the signed-in person's own entry in a department's access list. */
export async function fetchOwnAccess(
  client: GitHubClient,
  owner: string,
  repo: string,
  login: string,
): Promise<RecordEnvelope | null> {
  try {
    const id = login.toLowerCase();
    const stored = await readRecordFile(client, owner, repo, ACCESS_DEF.name, id);
    return stored?.record ?? null;
  } catch (error) {
    if (error instanceof GitHubError && error.status === 404) return null;
    throw error;
  }
}
