import type { FieldChange, LogEntry } from '../core/types';
import { formatWhen } from './RecordTable';
import { Empty } from './States';

export const ACTION_LABELS: Record<LogEntry['action'], string> = {
  create: 'Added',
  update: 'Changed',
  delete: 'Deleted',
  restore: 'Restored',
  import: 'Imported',
};

function show(value: FieldChange['before']): string {
  return value === null || value === '' ? 'empty' : String(value);
}

function Changes({ changes }: { changes: FieldChange[] }) {
  if (changes.length === 0) return null;
  return (
    <ul className="changes">
      {changes.map((change) => (
        <li key={change.field}>
          <strong>{change.field}</strong>: {show(change.before)} <span aria-hidden="true">→</span>
          <span className="sr-only"> became </span> {show(change.after)}
        </li>
      ))}
    </ul>
  );
}

/** The entries themselves, newest first. With showSection each names its section too. */
export function LogList({ log, showSection }: { log: LogEntry[]; showSection?: boolean }) {
  return (
    <ol className="log">
      {log.map((entry) => (
        <li key={entry.id}>
          <p>
            <strong>{ACTION_LABELS[entry.action]}</strong>{' '}
            {showSection ? `${entry.collection} / ${entry.recordId}` : entry.recordId} by {entry.by}
            <span className="hint"> · {formatWhen(entry.at)}</span>
          </p>
          <Changes changes={entry.changes} />
        </li>
      ))}
    </ol>
  );
}

/** The change log: who did what and when, newest first. Nothing here can be edited. */
export function LogPanel({ log }: { log: LogEntry[] }) {
  return (
    <section className="card" aria-labelledby="log-title">
      <h3 id="log-title">Change log</h3>
      <p className="hint">
        Every add, change, delete, restore and import is recorded here and cannot be removed.
      </p>
      {log.length === 0 ? <Empty>No changes recorded yet.</Empty> : <LogList log={log} />}
    </section>
  );
}
