import { useState } from 'react';
import type { ChangeEvent } from 'react';
import { canEdit } from '../../core/auth';
import {
  applyRestore,
  departmentExport,
  planRestore,
  readDepartment,
  restoreTotals,
} from '../../core/backup';
import type { RestoreStep } from '../../core/backup';
import { parseExport } from '../../core/exchange';
import type { Session } from '../../core/session';
import { downloadText } from '../../ui/ExchangePanel';
import { AccessBadge, Empty, Notice } from '../../ui/States';
import { MODULES } from '../registry';
import type { ModuleDef } from '../registry';

interface Message {
  kind: 'success' | 'error';
  text: string;
}

interface Preview {
  fileName: string;
  steps: RestoreStep[];
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : 'Something went wrong.';
}

async function downloadBackup(session: Session, module: ModuleDef): Promise<Message> {
  const lists = await readDepartment(session.storeFor(module.id), module.collections);
  const file = departmentExport(module.id, lists, session.actor, new Date());
  const name = `${module.id}-full-backup-${new Date().toISOString().slice(0, 10)}.json`;
  downloadText(name, JSON.stringify(file, null, 2), 'application/json');
  const count = Object.values(lists).reduce((sum, records) => sum + records.length, 0);
  return { kind: 'success', text: `Backup downloaded: ${count} records.` };
}

/** Download, choose a file, preview and restore, for one department. */
function useBackup(session: Session, module: ModuleDef) {
  const store = session.storeFor(module.id);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<Message | null>(null);
  const [preview, setPreview] = useState<Preview | null>(null);

  async function guard(work: () => Promise<Message | null>) {
    setBusy(true);
    setMessage(null);
    try {
      setMessage(await work());
    } catch (caught) {
      setMessage({ kind: 'error', text: messageOf(caught) });
    }
    setBusy(false);
  }

  return {
    busy,
    message,
    preview,
    closePreview: () => setPreview(null),
    download: () => guard(() => downloadBackup(session, module)),
    choose: (fileName: string, text: string) =>
      guard(async () => {
        setPreview(null);
        const file = parseExport(text);
        const existing = await readDepartment(store, Object.keys(file.collections));
        setPreview({
          fileName,
          steps: planRestore(module.id, existing, file, session.actor, new Date()),
        });
        return null;
      }),
    restore: (steps: RestoreStep[]) =>
      guard(async () => {
        const result = await applyRestore(store, steps);
        setPreview(null);
        if (result.error) {
          return {
            kind: 'error',
            text: `${result.error} (${result.saved} of ${result.total} saved.)`,
          };
        }
        return { kind: 'success', text: `Restore finished: ${result.saved} records saved.` };
      }),
  };
}

type BackupState = ReturnType<typeof useBackup>;

function PreviewBox({ preview, state }: { preview: Preview; state: BackupState }) {
  const totals = restoreTotals(preview.steps);
  const nothing = totals.add + totals.update === 0;
  return (
    <div className="preview" role="group" aria-label="Restore preview">
      <p>
        <strong>{preview.fileName}</strong> would add {totals.add}, update {totals.update} and leave{' '}
        {totals.unchanged} unchanged.
      </p>
      <ul className="changes">
        {preview.steps.map(({ collection, plan }) => (
          <li key={collection}>
            {collection}: add {plan.add.length}, update {plan.update.length}
          </li>
        ))}
      </ul>
      <div className="actions">
        <button
          type="button"
          className="button button-primary"
          disabled={state.busy || nothing}
          onClick={() => void state.restore(preview.steps)}
        >
          {state.busy ? 'Restoring…' : 'Restore these records'}
        </button>
        <button type="button" className="button" disabled={state.busy} onClick={state.closePreview}>
          Cancel
        </button>
      </div>
    </div>
  );
}

function DepartmentBackup({ session, module }: { session: Session; module: ModuleDef }) {
  const level = session.access[module.id] ?? 'none';
  const state = useBackup(session, module);
  const inputId = `restore-${module.id}`;

  async function pick(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file) await state.choose(file.name, await file.text());
  }

  return (
    <article className="card">
      <h2>{module.name}</h2>
      <p>
        <AccessBadge level={level} />
      </p>
      <div className="actions">
        <button
          type="button"
          className="button"
          disabled={state.busy}
          onClick={() => void state.download()}
        >
          Download full backup
        </button>
      </div>
      {canEdit(level) && (
        <div className="field">
          <label htmlFor={inputId}>Restore {module.name} from a backup file (.json)</label>
          <input
            id={inputId}
            type="file"
            accept=".json"
            disabled={state.busy}
            onChange={(e) => void pick(e)}
          />
        </div>
      )}
      {state.message && <Notice kind={state.message.kind}>{state.message.text}</Notice>}
      {state.preview && <PreviewBox preview={state.preview} state={state} />}
    </article>
  );
}

/** One file per department holding everything in it, and a way to bring it back. */
export function BackupPage({ session }: { session: Session }) {
  const open = MODULES.filter((module) => (session.access[module.id] ?? 'none') !== 'none');
  return (
    <main>
      <p className="eyebrow">Tool</p>
      <h1>Backup and restore</h1>
      <p className="intro">
        A full backup is one file with every record of a department, deleted ones included. Keep
        copies somewhere safe. Restoring shows what would change before anything is saved, and never
        erases records that are not in the file.
      </p>
      {open.length === 0 ? (
        <Empty>You have no department to back up.</Empty>
      ) : (
        <section className="grid" aria-label="Departments">
          {open.map((module) => (
            <DepartmentBackup key={module.id} session={session} module={module} />
          ))}
        </section>
      )}
      <p>
        <a className="link" href="#/">
          <span aria-hidden="true">←</span> All departments
        </a>
      </p>
    </main>
  );
}
