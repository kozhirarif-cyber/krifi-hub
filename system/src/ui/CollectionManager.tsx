import { useState } from 'react';
import type { ReactNode } from 'react';
import type { Actor, CollectionDef, RecordData, RecordStore, StoredRecord } from '../core/types';
import { ExchangePanel } from './ExchangePanel';
import { LogPanel } from './LogPanel';
import { RecordForm } from './RecordForm';
import { RecordTable } from './RecordTable';
import { Empty, ErrorState, Loading, Notice } from './States';
import { useCollection } from './useCollection';
import type { CollectionState, SaveRules } from './useCollection';

interface Props {
  moduleId: string;
  def: CollectionDef;
  store: RecordStore;
  actor: Actor;
  canEdit: boolean;
  /** The department's own rules around saving this list. */
  rules?: SaveRules;
  /** An extra panel that needs the loaded records, shown under the table. */
  renderExtra?(records: StoredRecord[]): ReactNode;
}

type FormMode = { kind: 'closed' } | { kind: 'add' } | { kind: 'edit'; stored: StoredRecord };

interface ListProps {
  def: CollectionDef;
  state: CollectionState;
  canEdit: boolean;
  showDeleted: boolean;
  onEdit(stored: StoredRecord): void;
}

interface ConfirmProps {
  stored: StoredRecord;
  busy: boolean;
  onConfirm(): void;
  onCancel(): void;
}

/** Asks before deleting, on the page itself so keyboard and screen-reader users can answer. */
function ConfirmDelete({ stored, busy, onConfirm, onCancel }: ConfirmProps) {
  return (
    <div className="preview" role="alertdialog" aria-labelledby="confirm-delete-text">
      <p id="confirm-delete-text">
        Delete <strong>{stored.record.id}</strong>? It stays in the system and can be restored.
      </p>
      <div className="actions">
        <button
          type="button"
          className="button button-danger"
          disabled={busy}
          onClick={onConfirm}
          autoFocus
        >
          Yes, delete
        </button>
        <button type="button" className="button" disabled={busy} onClick={onCancel}>
          Keep it
        </button>
      </div>
    </div>
  );
}

function RecordList({ def, state, canEdit, showDeleted, onEdit }: ListProps) {
  const [pending, setPending] = useState<StoredRecord | null>(null);
  const visible = state.records.filter((stored) => showDeleted || !stored.record.deletedAt);
  if (visible.length === 0) {
    return (
      <Empty>
        {state.records.length === 0
          ? 'No records yet.'
          : 'No active records. Deleted ones are hidden.'}
      </Empty>
    );
  }
  function confirm(stored: StoredRecord) {
    setPending(null);
    void state.remove(stored);
  }
  return (
    <>
      {pending && (
        <ConfirmDelete
          stored={pending}
          busy={state.busy}
          onConfirm={() => confirm(pending)}
          onCancel={() => setPending(null)}
        />
      )}
      <RecordTable
        def={def}
        records={visible}
        canEdit={canEdit}
        busy={state.busy}
        onEdit={onEdit}
        onDelete={setPending}
        onRestore={(stored) => void state.restore(stored)}
      />
    </>
  );
}

interface ToolbarProps {
  canEdit: boolean;
  busy: boolean;
  showDeleted: boolean;
  onAdd(): void;
  onReload(): void;
  onShowDeleted(show: boolean): void;
}

function Toolbar({ canEdit, busy, showDeleted, onAdd, onReload, onShowDeleted }: ToolbarProps) {
  return (
    <div className="actions">
      {canEdit && (
        <button type="button" className="button button-primary" onClick={onAdd} disabled={busy}>
          Add a record
        </button>
      )}
      <button type="button" className="button" onClick={onReload} disabled={busy}>
        Reload
      </button>
      <label className="check">
        <input
          type="checkbox"
          checked={showDeleted}
          onChange={(event) => onShowDeleted(event.target.checked)}
        />
        Show deleted records
      </label>
    </div>
  );
}

function NotReady({ state, label }: { state: CollectionState; label: string }) {
  if (state.status === 'loading') return <Loading label={`Loading ${label.toLowerCase()}…`} />;
  return (
    <ErrorState message={state.error ?? 'Could not load.'} onRetry={() => void state.reload()} />
  );
}

function Messages({ state }: { state: CollectionState }) {
  return (
    <>
      {state.notice && <Notice kind="success">{state.notice}</Notice>}
      {state.actionError && <Notice kind="error">{state.actionError}</Notice>}
    </>
  );
}

/**
 * The full add / change / delete / restore / log / export / import screen for
 * one collection. Every department reuses this with its own field list.
 */
export function CollectionManager(props: Props) {
  const { moduleId, def, store, actor, canEdit, renderExtra } = props;
  const state = useCollection(store, def, actor, props.rules);
  const [form, setForm] = useState<FormMode>({ kind: 'closed' });
  const [showDeleted, setShowDeleted] = useState(false);
  const shared = { moduleId, def, actor, canEdit, busy: state.busy };

  async function save(data: RecordData) {
    const ok =
      form.kind === 'edit' ? await state.update(form.stored, data) : await state.create(data);
    if (ok) setForm({ kind: 'closed' });
  }

  if (state.status !== 'ready') return <NotReady state={state} label={def.label} />;

  return (
    <div className="manager">
      <Toolbar
        canEdit={canEdit}
        busy={state.busy}
        showDeleted={showDeleted}
        onAdd={() => setForm({ kind: 'add' })}
        onReload={() => void state.reload()}
        onShowDeleted={setShowDeleted}
      />
      <Messages state={state} />
      {form.kind !== 'closed' && (
        <RecordForm
          key={form.kind === 'edit' ? form.stored.record.id : 'new'}
          def={def}
          editing={form.kind === 'edit' ? form.stored : null}
          busy={state.busy}
          onSave={(data) => void save(data)}
          onCancel={() => setForm({ kind: 'closed' })}
        />
      )}
      <RecordList
        def={def}
        state={state}
        canEdit={canEdit}
        showDeleted={showDeleted}
        onEdit={(stored) => setForm({ kind: 'edit', stored })}
      />
      {renderExtra?.(state.records)}
      <LogPanel log={state.log} />
      <ExchangePanel {...shared} records={state.records} onApply={state.applyImport} />
    </div>
  );
}
