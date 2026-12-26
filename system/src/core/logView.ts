import { toCsv } from './csv';
import type { FieldChange, LogAction, LogEntry } from './types';

/** Narrowing the change log by person, by action and by search text. */
export interface LogFilter {
  by: string;
  action: LogAction | '';
  text: string;
}

export const NO_FILTER: LogFilter = { by: '', action: '', text: '' };

function show(value: FieldChange['before']): string {
  return value === null || value === '' ? 'empty' : String(value);
}

export function describeChanges(changes: FieldChange[]): string {
  return changes.map((c) => `${c.field}: ${show(c.before)} -> ${show(c.after)}`).join('; ');
}

function matchesText(entry: LogEntry, text: string): boolean {
  const haystack = [entry.collection, entry.recordId, entry.by, describeChanges(entry.changes)];
  return haystack.join(' ').toLowerCase().includes(text);
}

export function filterLog(entries: LogEntry[], filter: LogFilter): LogEntry[] {
  const text = filter.text.trim().toLowerCase();
  return entries.filter(
    (entry) =>
      (!filter.by || entry.by === filter.by) &&
      (!filter.action || entry.action === filter.action) &&
      (!text || matchesText(entry, text)),
  );
}

/** Everyone who appears in the log, for the "person" filter. */
export function logPeople(entries: LogEntry[]): string[] {
  return [...new Set(entries.map((entry) => entry.by))].sort();
}

/** Adds a page of older entries, skipping any that are already there. */
export function appendLog(current: LogEntry[], older: LogEntry[]): LogEntry[] {
  const known = new Set(current.map((entry) => entry.id));
  return [...current, ...older.filter((entry) => !known.has(entry.id))];
}

export function logToCsv(entries: LogEntry[]): string {
  const columns = ['when', 'who', 'action', 'section', 'record', 'changes'];
  const rows = entries.map((entry) => ({
    when: entry.at,
    who: entry.by,
    action: entry.action,
    section: entry.collection,
    record: entry.recordId,
    changes: describeChanges(entry.changes),
  }));
  return toCsv(columns, rows);
}
