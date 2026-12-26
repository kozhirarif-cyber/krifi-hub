import { fetchOwnAccess, resolveLevel } from './access';
import { fetchAccess, fetchActor } from './auth';
import { createGitHubClient } from './githubClient';
import type { FetchLike, GitHubClient } from './githubClient';
import { createGitHubSharing, createMemorySharing } from './sharing';
import type { RepoSharing } from './sharing';
import { createGitHubStorage } from './storageGithub';
import { createMemoryStorage } from './storageMemory';
import type { AccessLevel, Actor, RecordStore } from './types';

export interface SessionModule {
  id: string;
  repo: string;
}

/** Everything the screens need after sign-in. */
export interface Session {
  actor: Actor;
  demo: boolean;
  access: Record<string, AccessLevel>;
  storeFor(moduleId: string): RecordStore;
  sharingFor(moduleId: string): RepoSharing;
}

function lookup<T>(items: Map<string, T>) {
  return (moduleId: string): T => {
    const item = items.get(moduleId);
    if (!item) throw new Error(`Unknown department: ${moduleId}`);
    return item;
  };
}

/** GitHub's level for one department, lowered by that department's access list. */
async function levelFor(client: GitHubClient, owner: string, repo: string, login: string) {
  const github = await fetchAccess(client, owner, repo);
  if (github === 'admin' || github === 'none') return github;
  return resolveLevel(github, await fetchOwnAccess(client, owner, repo, login));
}

/** Checks the access key with GitHub and finds out which departments it can open. */
export async function openSession(
  token: string,
  owner: string,
  modules: SessionModule[],
  fetchImpl?: FetchLike,
): Promise<Session> {
  const client = createGitHubClient(token, fetchImpl);
  const actor = await fetchActor(client);
  const levels = await Promise.all(
    modules.map((m) => levelFor(client, owner, m.repo, actor.login)),
  );
  const access: Record<string, AccessLevel> = {};
  const stores = new Map<string, RecordStore>();
  const sharing = new Map<string, RepoSharing>();
  modules.forEach((module, index) => {
    access[module.id] = levels[index];
    stores.set(module.id, createGitHubStorage(client, owner, module.repo));
    sharing.set(module.id, createGitHubSharing(client, owner, module.repo));
  });
  return { actor, demo: false, access, storeFor: lookup(stores), sharingFor: lookup(sharing) };
}

/** A practice session: full access, nothing leaves the browser tab. */
export function openDemoSession(modules: SessionModule[]): Session {
  const actor: Actor = { login: 'demo-user', name: 'Demo user' };
  const access: Record<string, AccessLevel> = {};
  const stores = new Map<string, RecordStore>();
  const sharing = new Map<string, RepoSharing>();
  for (const module of modules) {
    access[module.id] = 'admin';
    stores.set(module.id, createMemoryStorage(actor));
    sharing.set(module.id, createMemorySharing());
  }
  return { actor, demo: true, access, storeFor: lookup(stores), sharingFor: lookup(sharing) };
}
