import { useState } from 'react';
import type { FormEvent } from 'react';
import { validateData } from '../core/records';
import type { CollectionDef, FieldDef, RecordData, StoredRecord } from '../core/types';

interface Props {
  def: CollectionDef;
  editing: StoredRecord | null;
  busy: boolean;
  /** Replaces the default heading. */
  title?: string;
  onSave(data: RecordData): void;
  /** Leave out for a form that is always open, such as settings. */
  onCancel?(): void;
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
  /** The ID field cannot change once the record exists. */
  locked: boolean;
  onChange(value: string): void;
}

interface ControlProps extends Pick<FieldProps, 'field' | 'locked' | 'onChange'> {
  attrs: { id: string; value: string; required?: boolean };
}

function Control({ field, locked, onChange, attrs }: ControlProps) {
  if (field.type === 'longtext') {
    return <textarea {...attrs} rows={3} onChange={(event) => onChange(event.target.value)} />;
  }
  if (field.type === 'choice') {
    return (
      <select {...attrs} onChange={(event) => onChange(event.target.value)}>
        <option value="">Choose…</option>
        {field.options?.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    );
  }
  return (
    <input
      {...attrs}
      type={field.type === 'date' ? 'date' : 'text'}
      inputMode={field.type === 'number' ? 'decimal' : undefined}
      readOnly={locked}
      onChange={(event) => onChange(event.target.value)}
    />
  );
}

function Field({ field, value, error, locked, onChange }: FieldProps) {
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
        {locked && <span className="required"> (cannot be changed)</span>}
      </label>
      <Control field={field} locked={locked} onChange={onChange} attrs={shared} />
      {error && (
        <p id={`${id}-error`} className="field-error">
          {error}
        </p>
      )}
    </div>
  );
}

/** A form built from the collection's field list. Used for both add and edit. */
export function RecordForm({ def, editing, busy, title, onSave, onCancel }: Props) {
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
      aria-label={title ?? (editing ? 'Edit record' : 'Add record')}
    >
      <h3>{title ?? (editing ? `Edit ${editing.record.id}` : 'Add a record')}</h3>
      {def.fields.map((field) => (
        <Field
          key={field.key}
          field={field}
          value={draft[field.key]}
          error={errors[field.key]}
          locked={editing !== null && field.key === def.idField}
          onChange={(value) => setDraft((current) => ({ ...current, [field.key]: value }))}
        />
      ))}
      <div className="actions">
        <button type="submit" className="button button-primary" disabled={busy}>
          {busy ? 'Saving…' : 'Save'}
        </button>
        {onCancel && (
          <button type="button" className="button" onClick={onCancel} disabled={busy}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
