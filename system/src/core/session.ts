import { fetchAccess, fetchActor } from './auth';
import { createGitHubClient } from './githubClient';
import type { FetchLike } from './githubClient';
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
}

function storeLookup(stores: Map<string, RecordStore>) {
  return (moduleId: string): RecordStore => {
    const store = stores.get(moduleId);
    if (!store) throw new Error(`Unknown department: ${moduleId}`);
    return store;
  };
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
  const levels = await Promise.all(modules.map((m) => fetchAccess(client, owner, m.repo)));
  const access: Record<string, AccessLevel> = {};
  const stores = new Map<string, RecordStore>();
  modules.forEach((module, index) => {
    access[module.id] = levels[index];
    stores.set(module.id, createGitHubStorage(client, owner, module.repo));
  });
  return { actor, demo: false, access, storeFor: storeLookup(stores) };
}

/** A practice session: full access, nothing leaves the browser tab. */
export function openDemoSession(modules: SessionModule[]): Session {
  const actor: Actor = { login: 'demo-user', name: 'Demo user' };
  const access: Record<string, AccessLevel> = {};
  const stores = new Map<string, RecordStore>();
  for (const module of modules) {
    access[module.id] = 'edit';
    stores.set(module.id, createMemoryStorage(actor));
  }
  return { actor, demo: true, access, storeFor: storeLookup(stores) };
}
