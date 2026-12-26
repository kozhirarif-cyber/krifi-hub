import { useState } from 'react';
import type { FormEvent } from 'react';
import { validateData } from '../core/records';
import type { CollectionDef, FieldDef, RecordData, StoredRecord } from '../core/types';

interface Props {
  def: CollectionDef;
  editing: StoredRecord | null;
  busy: boolean;
  onSave(data: RecordData): void;
  onCancel(): void;
}

type Draft = Record<string, string>;

function toDraft(def: CollectionDef, data: RecordData | undefined): Draft {
  const draft: Draft = {};
  for (const field of def.fields) draft[field.key] = String(data?.[field.key] ?? '');
  return draft;
}

function toData(def: CollectionDef, draft: Draft): RecordData {
  const data: RecordData = {};
  for (const field of def.fields) {
    const raw = draft[field.key].trim();
    if (field.type === 'number' && raw !== '') {
      const parsed = Number(raw);
      data[field.key] = Number.isNaN(parsed) ? raw : parsed;
    } else data[field.key] = raw;
  }
  return data;
}

interface FieldProps {
  field: FieldDef;
  value: string;
  error?: string;
  onChange(value: string): void;
}

function Field({ field, value, error, onChange }: FieldProps) {
  const id = `field-${field.key}`;
  const shared = {
    id,
    value,
    required: field.required,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': error ? `${id}-error` : undefined,
  };
  return (
    <div className="field">
      <label htmlFor={id}>
        {field.label}
        {field.required && <span className="required"> (required)</span>}
      </label>
      {field.type === 'longtext' ? (
        <textarea {...shared} rows={3} onChange={(event) => onChange(event.target.value)} />
      ) : (
        <input
          {...shared}
          type={field.type === 'date' ? 'date' : 'text'}
          inputMode={field.type === 'number' ? 'decimal' : undefined}
          onChange={(event) => onChange(event.target.value)}
        />
      )}
      {error && (
        <p id={`${id}-error`} className="field-error">
          {error}
        </p>
      )}
    </div>
  );
}

/** A form built from the collection's field list. Used for both add and edit. */
export function RecordForm({ def, editing, busy, onSave, onCancel }: Props) {
  const [draft, setDraft] = useState<Draft>(() => toDraft(def, editing?.record.data));
  const [errors, setErrors] = useState<Record<string, string>>({});

  function submit(event: FormEvent) {
    event.preventDefault();
    const data = toData(def, draft);
    const found = validateData(def, data);
    setErrors(found);
    if (Object.keys(found).length === 0) onSave(data);
  }

  return (
    <form
      className="card"
      onSubmit={submit}
      noValidate
      aria-label={editing ? 'Edit record' : 'Add record'}
    >
      <h3>{editing ? `Edit ${editing.record.id}` : 'Add a record'}</h3>
      {def.fields.map((field) => (
        <Field
          key={field.key}
          field={field}
          value={draft[field.key]}
          error={errors[field.key]}
          onChange={(value) => setDraft((current) => ({ ...current, [field.key]: value }))}
        />
      ))}
      <div className="actions">
        <button type="submit" className="button button-primary" disabled={busy}>
          {busy ? 'Saving…' : 'Save'}
        </button>
        <button type="button" className="button" onClick={onCancel} disabled={busy}>
          Cancel
        </button>
      </div>
    </form>
  );
}
