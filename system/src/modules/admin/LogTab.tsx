import { useCallback, useEffect, useState } from 'react';
import { appendLog, filterLog, logPeople, logToCsv, NO_FILTER } from '../../core/logView';
import type { LogFilter } from '../../core/logView';
import type { Session } from '../../core/session';
import type { LogAction, LogEntry, RecordStore } from '../../core/types';
import { downloadText } from '../../ui/ExchangePanel';
import { ACTION_LABELS, LogList } from '../../ui/LogPanel';
import { Empty, ErrorState, Loading } from '../../ui/States';
import { DepartmentPicker, openDepartments } from './AccessTab';

interface LogState {
  status: 'loading' | 'ready' | 'error';
  entries: LogEntry[];
  page: number;
  /** True once a page came back empty: there is nothing older. */
  finished: boolean;
  error: string | null;
}

const START: LogState = { status: 'loading', entries: [], page: 0, finished: false, error: null };

/** Reads a department's whole change log, one page of 100 changes at a time. */
function useLog(store: RecordStore) {
  const [state, setState] = useState<LogState>(START);

  const load = useCallback(
    async (page: number) => {
      setState((current) => ({ ...(page === 1 ? START : current), status: 'loading' }));
      try {
        const older = await store.history(undefined, undefined, page);
        setState((current) => ({
          status: 'ready',
          entries: appendLog(page === 1 ? [] : current.entries, older),
          page,
          finished: older.length === 0,
          error: null,
        }));
      } catch (caught) {
        const error = caught instanceof Error ? caught.message : 'Could not load the log.';
        setState((current) => ({ ...current, status: 'error', error }));
      }
    },
    [store],
  );

  useEffect(() => {
    void load(1);
  }, [load]);

  return { ...state, load };
}

interface FiltersProps {
  filter: LogFilter;
  people: string[];
  onChange(filter: LogFilter): void;
}

function Filters({ filter, people, onChange }: FiltersProps) {
  const set = (part: Partial<LogFilter>) => onChange({ ...filter, ...part });
  return (
    <div className="filters">
      <div className="field">
        <label htmlFor="log-person">Person</label>
        <select id="log-person" value={filter.by} onChange={(e) => set({ by: e.target.value })}>
          <option value="">Everyone</option>
          {people.map((person) => (
            <option key={person}>{person}</option>
          ))}
        </select>
      </div>
      <div className="field">
        <label htmlFor="log-action">Action</label>
        <select
          id="log-action"
          value={filter.action}
          onChange={(e) => set({ action: e.target.value as LogAction | '' })}
        >
          <option value="">Every action</option>
          {Object.entries(ACTION_LABELS).map(([action, label]) => (
            <option key={action} value={action}>
              {label}
            </option>
          ))}
        </select>
      </div>
      <div className="field">
        <label htmlFor="log-text">Search</label>
        <input
          id="log-text"
          type="text"
          value={filter.text}
          onChange={(e) => set({ text: e.target.value })}
        />
      </div>
    </div>
  );
}

function LogResults({ store, moduleId }: { store: RecordStore; moduleId: string }) {
  const log = useLog(store);
  const [filter, setFilter] = useState<LogFilter>(NO_FILTER);
  const shown = filterLog(log.entries, filter);
  const fileName = `${moduleId}-change-log-${new Date().toISOString().slice(0, 10)}.csv`;

  if (log.status === 'error') {
    return <ErrorState message={log.error ?? 'Could not load.'} onRetry={() => void log.load(1)} />;
  }
  if (log.status === 'loading' && log.entries.length === 0) {
    return <Loading label="Loading the change log…" />;
  }
  if (log.entries.length === 0) return <Empty>No changes recorded yet in this department.</Empty>;
  return (
    <>
      <Filters filter={filter} people={logPeople(log.entries)} onChange={setFilter} />
      <p className="hint" role="status">
        Showing {shown.length} of {log.entries.length} loaded changes.
      </p>
      {shown.length === 0 ? <Empty>No change matches.</Empty> : <LogList log={shown} showSection />}
      <div className="actions">
        <button
          type="button"
          className="button"
          disabled={log.finished || log.status === 'loading'}
          onClick={() => void log.load(log.page + 1)}
        >
          {log.finished ? 'No older changes' : 'Load older changes'}
        </button>
        <button
          type="button"
          className="button"
          disabled={shown.length === 0}
          onClick={() => downloadText(fileName, `\uFEFF${logToCsv(shown)}`, 'text/csv')}
        >
          Download these changes (CSV)
        </button>
      </div>
    </>
  );
}

/** Every change in one department, across all its sections, with filters and export. */
export function LogTab({ session }: { session: Session }) {
  const departments = openDepartments(session);
  const [chosen, setChosen] = useState(departments[0]?.id ?? '');
  if (!chosen) return <Empty>You have no department to look at.</Empty>;
  return (
    <section aria-labelledby="log-tab-title">
      <h2 id="log-tab-title">Change log</h2>
      <p className="hint">
        Every add, change, delete, restore and import in the chosen department. Nothing here can be
        edited or removed.
      </p>
      <DepartmentPicker value={chosen} options={departments} onChange={setChosen} />
      <LogResults key={chosen} store={session.storeFor(chosen)} moduleId={chosen} />
    </section>
  );
}
