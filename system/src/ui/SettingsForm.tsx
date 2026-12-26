import { displayValue } from '../core/records';
import type { Actor, CollectionDef, RecordData, RecordStore, StoredRecord } from '../core/types';
import { LogPanel } from './LogPanel';
import { RecordForm } from './RecordForm';
import { Empty, ErrorState, Loading, Notice } from './States';
import { useCollection } from './useCollection';

interface Props {
  store: RecordStore;
  actor: Actor;
  def: CollectionDef;
  /** Settings are one record with this fixed ID. */
  id: string;
  title: string;
  editable: boolean;
}

function Summary({ def, stored }: { def: CollectionDef; stored: StoredRecord | null }) {
  if (!stored) return <Empty>No settings have been saved yet.</Empty>;
  return (
    <dl className="card summary">
      {def.fields.map((field) => (
        <div key={field.key}>
          <dt>{field.label}</dt>
          <dd>{displayValue(field, stored.record.data[field.key]) || 'Not set'}</dd>
        </div>
      ))}
    </dl>
  );
}

/** A form for one-of-a-kind settings: a single record, always open, fully logged. */
export function SettingsForm({ store, actor, def, id, title, editable }: Props) {
  const state = useCollection(store, def, actor);
  const stored = state.records.find((item) => item.record.id === id) ?? null;

  function save(data: RecordData) {
    void (stored ? state.update(stored, data) : state.create(data, id));
  }

  if (state.status === 'loading') return <Loading label="Loading settings…" />;
  if (state.status === 'error') {
    return (
      <ErrorState message={state.error ?? 'Could not load.'} onRetry={() => void state.reload()} />
    );
  }
  return (
    <>
      {state.notice && <Notice kind="success">Settings saved.</Notice>}
      {state.actionError && <Notice kind="error">{state.actionError}</Notice>}
      {editable ? (
        <RecordForm
          key={stored?.revision ?? 'new'}
          def={def}
          editing={stored}
          busy={state.busy}
          title={title}
          onSave={save}
        />
      ) : (
        <Summary def={def} stored={stored} />
      )}
      <LogPanel log={state.log} />
    </>
  );
}
