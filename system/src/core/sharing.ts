import type { GitHubClient } from './githubClient';
import type { RecordEnvelope } from './types';

/** Who GitHub itself lets into one data repository. */
export interface SharingState {
  collaborators: string[];
  invitations: { id: number; login: string }[];
}

/** Reads and changes who a repository is shared with. Only its owner can use this. */
export interface RepoSharing {
  list(): Promise<SharingState>;
  invite(login: string): Promise<void>;
  removeCollaborator(login: string): Promise<void>;
  cancelInvitation(id: number): Promise<void>;
}

export function createGitHubSharing(
  client: GitHubClient,
  owner: string,
  repo: string,
): RepoSharing {
  const base = `/repos/${owner}/${repo}`;
  const person = (login: string) => `${base}/collaborators/${encodeURIComponent(login)}`;

  return {
    async list() {
      const [people, invitations] = await Promise.all([
        client.rest<{ login: string }[]>(
          'GET',
          `${base}/collaborators?affiliation=direct&per_page=100`,
        ),
        client.rest<{ id: number; invitee: { login: string } | null }[]>(
          'GET',
          `${base}/invitations?per_page=100`,
        ),
      ]);
      return {
        collaborators: people.map((item) => item.login),
        invitations: invitations
          .filter((item) => item.invitee !== null)
          .map((item) => ({ id: item.id, login: item.invitee?.login ?? '' })),
      };
    },
    async invite(login) {
      await client.rest('PUT', person(login));
    },
    async removeCollaborator(login) {
      await client.rest('DELETE', person(login));
    },
    async cancelInvitation(id) {
      await client.rest('DELETE', `${base}/invitations/${id}`);
    },
  };
}

/** Sharing for the demo and for tests. An invitation is accepted by calling accept(). */
export function createMemorySharing(): RepoSharing & { accept(login: string): void } {
  let collaborators: string[] = [];
  let invitations: { id: number; login: string }[] = [];
  let counter = 0;
  const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

  return {
    async list() {
      return { collaborators: [...collaborators], invitations: invitations.map((i) => ({ ...i })) };
    },
    async invite(login) {
      const known =
        collaborators.some((c) => same(c, login)) || invitations.some((i) => same(i.login, login));
      if (known) return;
      counter += 1;
      invitations.push({ id: counter, login });
    },
    async removeCollaborator(login) {
      collaborators = collaborators.filter((c) => !same(c, login));
    },
    async cancelInvitation(id) {
      invitations = invitations.filter((i) => i.id !== id);
    },
    accept(login) {
      const invitation = invitations.find((i) => same(i.login, login));
      if (!invitation) return;
      invitations = invitations.filter((i) => i !== invitation);
      collaborators.push(invitation.login);
    },
  };
}

export type SharingStatus = 'active' | 'invited' | 'not-invited' | 'unlisted' | 'unlisted-invite';

export interface SharingRow {
  login: string;
  /** The level in the access list, or null when the person is not on it. */
  level: string | null;
  status: SharingStatus;
  invitationId: number | null;
}

/**
 * Lines up the department's access list with what GitHub reports, so the admin
 * sees who still needs an invitation and who is shared but not on the list.
 * The owner is left out: the owner always has access.
 */
export function compareSharing(
  records: RecordEnvelope[],
  state: SharingState,
  owner: string,
): SharingRow[] {
  const key = (login: string) => login.toLowerCase();
  const listed = new Map(records.filter((r) => !r.deletedAt).map((r) => [key(r.id), r] as const));
  const active = new Set(state.collaborators.map(key));
  const pending = new Map(state.invitations.map((i) => [key(i.login), i.id] as const));
  const everyone = new Set([...listed.keys(), ...active, ...pending.keys()]);
  everyone.delete(key(owner));

  return [...everyone].sort().map((login) => {
    const record = listed.get(login);
    const invitationId = pending.get(login) ?? null;
    const level = record ? String(record.data.level ?? '') : null;
    let status: SharingStatus;
    if (active.has(login)) status = record ? 'active' : 'unlisted';
    else if (invitationId !== null) status = record ? 'invited' : 'unlisted-invite';
    else status = 'not-invited';
    return { login, level, status, invitationId };
  });
}
