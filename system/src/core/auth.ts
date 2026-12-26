import { GitHubError } from './githubClient';
import type { GitHubClient } from './githubClient';
import type { AccessLevel, Actor } from './types';

const TOKEN_KEY = 'krifi.system.accessKey';

interface RepoPermissions {
  admin?: boolean;
  push?: boolean;
  pull?: boolean;
}

/** Maps what GitHub reports for a repository to the level this system shows. */
export function levelFromPermissions(permissions: RepoPermissions | undefined): AccessLevel {
  if (!permissions) return 'none';
  if (permissions.admin) return 'admin';
  if (permissions.push) return 'edit';
  if (permissions.pull) return 'read';
  return 'none';
}

export function canEdit(level: AccessLevel): boolean {
  return level === 'edit' || level === 'admin';
}

export async function fetchActor(client: GitHubClient): Promise<Actor> {
  const user = await client.rest<{ login: string; name: string | null }>('GET', '/user');
  return { login: user.login, name: user.name ?? user.login };
}

/** A repository the key cannot see counts as "no access", not as an error. */
export async function fetchAccess(
  client: GitHubClient,
  owner: string,
  repo: string,
): Promise<AccessLevel> {
  try {
    const result = await client.rest<{ permissions?: RepoPermissions }>(
      'GET',
      `/repos/${owner}/${repo}`,
    );
    return levelFromPermissions(result.permissions);
  } catch (error) {
    if (error instanceof GitHubError && (error.status === 404 || error.status === 403)) {
      return 'none';
    }
    throw error;
  }
}

type KeyValueStore = Pick<globalThis.Storage, 'getItem' | 'setItem' | 'removeItem'>;

/**
 * Keeps the access key on this device only. "Remember" uses storage that
 * survives closing the browser; otherwise the key is gone when the tab closes.
 */
export function createTokenStore(remembered: KeyValueStore, tabOnly: KeyValueStore) {
  return {
    load(): string | null {
      return tabOnly.getItem(TOKEN_KEY) ?? remembered.getItem(TOKEN_KEY);
    },
    save(token: string, remember: boolean): void {
      this.clear();
      (remember ? remembered : tabOnly).setItem(TOKEN_KEY, token);
    },
    clear(): void {
      remembered.removeItem(TOKEN_KEY);
      tabOnly.removeItem(TOKEN_KEY);
    },
  };
}
