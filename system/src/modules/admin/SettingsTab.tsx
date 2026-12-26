import { displayValue } from '../../core/records';
import type { Session } from '../../core/session';
import type { RecordData, StoredRecord } from '../../core/types';
import { LogPanel } from '../../ui/LogPanel';
import { RecordForm } from '../../ui/RecordForm';
import { Empty, ErrorState, Loading, Notice } from '../../ui/States';
import { useCollection } from '../../ui/useCollection';
import { SETTINGS_DEF, SETTINGS_ID } from './defs';

function Summary({ stored }: { stored: StoredRecord | null }) {
  if (!stored) return <Empty>No settings have been saved yet.</Empty>;
  return (
    <dl className="card summary">
      {SETTINGS_DEF.fields.map((field) => (
        <div key={field.key}>
          <dt>{field.label}</dt>
          <dd>{displayValue(field, stored.record.data[field.key]) || 'Not set'}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Company details used across departments, such as on invoices. One record, fully logged. */
export function SettingsTab({ session, editable }: { session: Session; editable: boolean }) {
  const state = useCollection(session.storeFor('admin'), SETTINGS_DEF, session.actor);
  const stored = state.records.find((item) => item.record.id === SETTINGS_ID) ?? null;

  function save(data: RecordData) {
    void (stored ? state.update(stored, data) : state.create(data, SETTINGS_ID));
  }

  if (state.status === 'loading') return <Loading label="Loading settings…" />;
  if (state.status === 'error') {
    return (
      <ErrorState message={state.error ?? 'Could not load.'} onRetry={() => void state.reload()} />
    );
  }
  return (
    <section aria-labelledby="settings-title">
      <h2 id="settings-title">Settings</h2>
      <p className="hint">Company details that other departments use, for example on invoices.</p>
      {state.notice && <Notice kind="success">Settings saved.</Notice>}
      {state.actionError && <Notice kind="error">{state.actionError}</Notice>}
      {editable ? (
        <RecordForm
          key={stored?.revision ?? 'new'}
          def={SETTINGS_DEF}
          editing={stored}
          busy={state.busy}
          title="Company settings"
          onSave={save}
        />
      ) : (
        <Summary stored={stored} />
      )}
      <LogPanel log={state.log} />
    </section>
  );
}
