import type { FieldChange, LogEntry } from '../core/types';
import { formatWhen } from './RecordTable';
import { Empty } from './States';

const ACTION_LABELS: Record<LogEntry['action'], string> = {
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

/** The change log: who did what and when, newest first. Nothing here can be edited. */
export function LogPanel({ log }: { log: LogEntry[] }) {
  return (
    <section className="card" aria-labelledby="log-title">
      <h3 id="log-title">Change log</h3>
      <p className="hint">
        Every add, change, delete, restore and import is recorded here and cannot be removed.
      </p>
      {log.length === 0 ? (
        <Empty>No changes recorded yet.</Empty>
      ) : (
        <ol className="log">
          {log.map((entry) => (
            <li key={entry.id}>
              <p>
                <strong>{ACTION_LABELS[entry.action]}</strong> {entry.recordId} by {entry.by}
                <span className="hint"> · {formatWhen(entry.at)}</span>
              </p>
              <Changes changes={entry.changes} />
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
