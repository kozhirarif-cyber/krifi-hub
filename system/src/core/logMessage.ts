import { isValidCollectionName, isValidId } from './records';
import type { FieldChange, LogAction, SaveRequest } from './types';

const ACTIONS: LogAction[] = ['create', 'update', 'delete', 'restore', 'import'];
const SUBJECT = /^\[(\w+)\] ([a-z][a-z0-9-]*)\/([A-Za-z0-9-]+)$/;
const CHANGES_PREFIX = 'changes: ';
const MAX_VALUE_LENGTH = 120;

function shorten(value: FieldChange['before']): FieldChange['before'] {
  if (typeof value !== 'string' || value.length <= MAX_VALUE_LENGTH) return value;
  return `${value.slice(0, MAX_VALUE_LENGTH)}…`;
}

/**
 * The change log is the storage history itself. Each save writes this message,
 * so who and when come from GitHub and what changed comes from here.
 */
export function buildLogMessage(
  request: Pick<SaveRequest, 'record' | 'action' | 'changes'>,
): string {
  const { record, action, changes } = request;
  const subject = `[${action}] ${record.collection}/${record.id}`;
  if (changes.length === 0) return subject;
  const short = changes.map((c) => ({
    field: c.field,
    before: shorten(c.before),
    after: shorten(c.after),
  }));
  return `${subject}\n\n${CHANGES_PREFIX}${JSON.stringify(short)}`;
}

export interface ParsedLogMessage {
  action: LogAction;
  collection: string;
  recordId: string;
  changes: FieldChange[];
}

function parseChanges(body: string): FieldChange[] {
  const line = body.split('\n').find((l) => l.startsWith(CHANGES_PREFIX));
  if (!line) return [];
  try {
    const parsed: unknown = JSON.parse(line.slice(CHANGES_PREFIX.length));
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((c) => typeof c === 'object' && c !== null && typeof c.field === 'string')
      .map((c) => ({ field: c.field, before: c.before ?? null, after: c.after ?? null }));
  } catch {
    return [];
  }
}

/** Returns null for history entries this system did not write. */
export function parseLogMessage(message: string): ParsedLogMessage | null {
  const [subject, ...rest] = message.split('\n');
  const match = SUBJECT.exec(subject.trim());
  if (!match) return null;
  const [, action, collection, recordId] = match;
  if (!ACTIONS.includes(action as LogAction)) return null;
  if (!isValidCollectionName(collection) || !isValidId(recordId)) return null;
  return {
    action: action as LogAction,
    collection,
    recordId,
    changes: parseChanges(rest.join('\n')),
  };
}
