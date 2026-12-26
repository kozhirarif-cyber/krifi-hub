import { useState } from 'react';
import type { ChangeEvent } from 'react';
import {
  buildExport,
  parseExport,
  planCsvImport,
  planImport,
  recordsToCsv,
} from '../core/exchange';
import type { ImportPlan } from '../core/exchange';
import type { Actor, CollectionDef, StoredRecord } from '../core/types';
import { Notice } from './States';

interface Props {
  moduleId: string;
  def: CollectionDef;
  records: StoredRecord[];
  actor: Actor;
  canEdit: boolean;
  busy: boolean;
  onApply(plan: ImportPlan): Promise<boolean>;
}

interface Preview {
  fileName: string;
  plan: ImportPlan;
  errors: string[];
}

export function downloadText(fileName: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}

function buildPreview(props: Props, fileName: string, text: string): Preview {
  const now = new Date();
  if (fileName.toLowerCase().endsWith('.csv')) {
    const result = planCsvImport(props.def, props.records, text, props.actor, now);
    return { fileName, ...result };
  }
  const file = parseExport(text);
  const incoming = file.collections[props.def.name] ?? [];
  return { fileName, plan: planImport(props.records, incoming, props.actor, now), errors: [] };
}

function ExportButtons({ moduleId, def, records, actor }: Props) {
  const all = records.map((stored) => stored.record);
  const name = `${moduleId}-${def.name}-${new Date().toISOString().slice(0, 10)}`;

  function exportJson() {
    const file = buildExport(moduleId, { [def.name]: all }, actor, new Date());
    downloadText(`${name}.json`, JSON.stringify(file, null, 2), 'application/json');
  }

  function exportCsv() {
    // The leading mark tells Excel the file is UTF-8, so every language shows correctly.
    downloadText(`${name}.csv`, `\uFEFF${recordsToCsv(def, all)}`, 'text/csv');
  }

  return (
    <div className="actions">
      <button type="button" className="button" onClick={exportJson}>
        Download backup (JSON)
      </button>
      <button type="button" className="button" onClick={exportCsv}>
        Download spreadsheet (CSV)
      </button>
    </div>
  );
}

interface PreviewProps {
  preview: Preview;
  busy: boolean;
  onApply(): void;
  onCancel(): void;
}

function PreviewBox({ preview, busy, onApply, onCancel }: PreviewProps) {
  const { plan, errors } = preview;
  const nothing = plan.add.length + plan.update.length === 0;
  return (
    <div className="preview" role="group" aria-label="Import preview">
      <p>
        <strong>{preview.fileName}</strong> would add {plan.add.length}, update {plan.update.length}{' '}
        and leave {plan.unchanged} unchanged.
      </p>
      {errors.length > 0 && (
        <ul className="changes">
          {errors.map((error) => (
            <li key={error}>{error}</li>
          ))}
        </ul>
      )}
      <div className="actions">
        <button
          type="button"
          className="button button-primary"
          disabled={busy || nothing}
          onClick={onApply}
        >
          {busy ? 'Importing…' : 'Apply import'}
        </button>
        <button type="button" className="button" disabled={busy} onClick={onCancel}>
          Cancel
        </button>
      </div>
    </div>
  );
}

/** Lets the user pick a file, shows what it would change, and applies it on request. */
function ImportBox(props: Props) {
  const [preview, setPreview] = useState<Preview | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function choose(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setError(null);
    try {
      setPreview(buildPreview(props, file.name, await file.text()));
    } catch (caught) {
      setPreview(null);
      setError(caught instanceof Error ? caught.message : 'This file could not be read.');
    }
  }

  return (
    <>
      <div className="field">
        <label htmlFor="import-file">Import a backup (.json) or spreadsheet (.csv)</label>
        <input
          id="import-file"
          type="file"
          accept=".json,.csv"
          onChange={(event) => void choose(event)}
          disabled={props.busy}
        />
      </div>
      {error && <Notice kind="error">{error}</Notice>}
      {preview && (
        <PreviewBox
          preview={preview}
          busy={props.busy}
          onCancel={() => setPreview(null)}
          onApply={() => void props.onApply(preview.plan).then(() => setPreview(null))}
        />
      )}
    </>
  );
}

/** Download everything as a backup or a spreadsheet, and bring such a file back in. */
export function ExchangePanel(props: Props) {
  return (
    <section className="card" aria-labelledby="exchange-title">
      <h3 id="exchange-title">Export and import</h3>
      <p className="hint">
        The backup keeps everything, including deleted records. The spreadsheet opens in Excel.
      </p>
      <ExportButtons {...props} />
      {props.canEdit && <ImportBox {...props} />}
    </section>
  );
}
