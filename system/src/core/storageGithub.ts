import { decodeBase64, encodeBase64 } from './base64';
import { GitHubError } from './githubClient';
import type { GitHubClient } from './githubClient';
import { buildLogMessage, parseLogMessage } from './logMessage';
import { isRecordEnvelope, isValidCollectionName, isValidId } from './records';
import { ConflictError } from './types';
import type { LogEntry, RecordStore, SaveRequest, StoredRecord } from './types';

const DATA_ROOT = 'data';

const LIST_QUERY = `
query ListRecords($owner: String!, $repo: String!, $expression: String!) {
  repository(owner: $owner, name: $repo) {
    object(expression: $expression) {
      ... on Tree {
        entries { name oid object { ... on Blob { text } } }
      }
    }
  }
}`;

interface ListResult {
  repository: {
    object: { entries?: { name: string; oid: string; object: { text?: string | null } }[] } | null;
  } | null;
}

interface CommitItem {
  sha: string;
  commit: { message: string; author: { name: string; date: string } | null };
  author: { login: string } | null;
}

function folderOf(collection: string): string {
  if (!isValidCollectionName(collection)) throw new Error(`Invalid collection name: ${collection}`);
  return `${DATA_ROOT}/${collection}`;
}

function fileOf(collection: string, id: string): string {
  if (!isValidId(id)) throw new Error(`Invalid record ID: ${id}`);
  return `${folderOf(collection)}/${id}.json`;
}

function parseRecord(text: string | null | undefined, revision: string): StoredRecord | null {
  if (!text) return null;
  try {
    const parsed: unknown = JSON.parse(text);
    return isRecordEnvelope(parsed) ? { record: parsed, revision } : null;
  } catch {
    return null;
  }
}

function toLogEntry(item: CommitItem): LogEntry | null {
  const parsed = parseLogMessage(item.commit.message);
  if (!parsed) return null;
  return {
    id: item.sha,
    at: item.commit.author?.date ?? '',
    by: item.author?.login ?? item.commit.author?.name ?? 'unknown',
    ...parsed,
  };
}

/**
 * Stores each record as one small file in a GitHub repository:
 * data/<collection>/<id>.json. Every save is one recorded change on GitHub,
 * which is also where the change log is read from.
 */
export function createGitHubStorage(
  client: GitHubClient,
  owner: string,
  repo: string,
): RecordStore {
  const base = `/repos/${owner}/${repo}`;

  return {
    async list(collection) {
      const expression = `HEAD:${folderOf(collection)}`;
      const data = await client.graphql<ListResult>(LIST_QUERY, { owner, repo, expression });
      if (!data.repository) throw new GitHubError(404, 'Not found, or no access to this data.');
      const entries = data.repository.object?.entries ?? [];
      return entries
        .filter((entry) => entry.name.endsWith('.json'))
        .map((entry) => parseRecord(entry.object?.text, entry.oid))
        .filter((stored): stored is StoredRecord => stored !== null);
    },

    async save(request: SaveRequest) {
      const { record, revision } = request;
      const body = {
        message: buildLogMessage(request),
        content: encodeBase64(`${JSON.stringify(record, null, 2)}\n`),
        ...(revision ? { sha: revision } : {}),
      };
      try {
        const path = `${base}/contents/${fileOf(record.collection, record.id)}`;
        const result = await client.rest<{ content: { sha: string } }>('PUT', path, body);
        return { record, revision: result.content.sha };
      } catch (error) {
        const clash =
          error instanceof GitHubError && (error.status === 409 || error.status === 422);
        if (clash) throw new ConflictError();
        throw error;
      }
    },

    async history(collection, recordId, page = 1) {
      const folder = collection ? folderOf(collection) : DATA_ROOT;
      const target = collection && recordId ? fileOf(collection, recordId) : folder;
      const path = `${base}/commits?path=${encodeURIComponent(target)}&per_page=100&page=${page}`;
      const commits = await client.rest<CommitItem[]>('GET', path);
      return commits.map(toLogEntry).filter((entry): entry is LogEntry => entry !== null);
    },
  };
}

/** Reads one record file directly. Used to double-check a save. */
export async function readRecordFile(
  client: GitHubClient,
  owner: string,
  repo: string,
  collection: string,
  id: string,
): Promise<StoredRecord | null> {
  const path = `/repos/${owner}/${repo}/contents/${fileOf(collection, id)}`;
  const file = await client.rest<{ content: string; sha: string }>('GET', path);
  return parseRecord(decodeBase64(file.content), file.sha);
}
